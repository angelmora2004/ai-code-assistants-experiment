import { Router } from 'express';
import { pool, withTransaction } from '../services/db.js';
import { v4 as uuidv4 } from 'uuid';
import { publishEvent } from './events.js';
import { logCtx, errorCtx } from '../services/logger.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/events/:id/holds', requireAuth, async (req, res) => {
  const { id: eventId } = req.params;
  const seatIds = (req.body?.seatIds || []).slice(0, 6);
  const queueId = req.body?.queueId;
  if (!Array.isArray(seatIds) || seatIds.length === 0) return res.status(400).json({ error: 'seatIds required' });

  try {
    const result = await withTransaction(async (client) => {
      // event info & high demand check
      const { rows: evRows } = await client.query('SELECT id, high_demand FROM event WHERE id=$1', [eventId]);
      const ev = evRows[0];
      if (!ev) throw Object.assign(new Error('Event not found'), { status: 404 });
      if (ev.high_demand) {
        if (!queueId) throw Object.assign(new Error('queueId required for high-demand event'), { status: 400 });
        const { rows: qRows } = await client.query(
          'SELECT id, admitted_at FROM queue_entry WHERE id=$1 AND event_id=$2 AND user_id=$3',
          [queueId, eventId, req.user.id]
        );
        const qe = qRows[0];
        if (!qe || !qe.admitted_at) throw Object.assign(new Error('Queue not admitted'), { status: 403 });
      }
      // user limits
      const { rows: userCountRows } = await client.query(
        `SELECT count(*)::int as c FROM seat_status WHERE event_id=$1 AND order_id IS NOT NULL AND EXISTS (
           SELECT 1 FROM "order" o WHERE o.id=seat_status.order_id AND o.user_id=$2 AND o.status='PAID'
         )`,
        [eventId, req.user.id]
      );
      if (userCountRows[0].c + seatIds.length > 8) {
        throw Object.assign(new Error('User seat limit exceeded'), { status: 422 });
      }

      const holdId = uuidv4();
      const ttlMin = parseInt(process.env.HOLD_TTL_MINUTES || '8', 10);
      const expiresAt = new Date(Date.now() + ttlMin * 60 * 1000).toISOString();

      const conflicts = [];
      // Lock seats rows
      for (const seatId of seatIds) {
        const { rows } = await client.query(
          `SELECT * FROM seat_status WHERE event_id=$1 AND seat_id=$2 FOR UPDATE`,
          [eventId, seatId]
        );
        const ss = rows[0];
        if (!ss || ss.status !== 'AVAILABLE') {
          conflicts.push(seatId);
        }
      }
      if (conflicts.length) {
        const err = new Error('conflicts');
        err.status = 409;
        err.conflicts = conflicts;
        throw err;
      }

      // Update to HELD with version bump
      const seats = [];
      for (const seatId of seatIds) {
        const { rows } = await client.query(
          `UPDATE seat_status SET status='HELD', hold_id=$3, version=version+1
           WHERE event_id=$1 AND seat_id=$2 AND status='AVAILABLE'
           RETURNING seat_id`,
          [eventId, seatId, holdId]
        );
        if (!rows[0]) {
          conflicts.push(seatId);
        } else {
          seats.push(rows[0].seat_id);
        }
      }
      if (conflicts.length) {
        const err = new Error('conflicts');
        err.status = 409;
        err.conflicts = conflicts;
        throw err;
      }

      await client.query(
        `INSERT INTO hold (id, event_id, user_id, seats, expires_at, created_at)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [holdId, eventId, req.user.id, seats, expiresAt, new Date().toISOString()]
      );

      // emit SeatHeld
      for (const s of seats) {
        publishEvent(eventId, 'SeatHeld', { seatId: s, holdId, expiresAt });
        logCtx({ eventId, holdId, seatId: s }, 'SeatHeld');
      }

      return { holdId, expiresAt, seats };
    });

    res.status(201).json(result);
  } catch (e) {
    if (e.status === 409) return res.status(409).json({ error: 'Seat conflict', conflicts: e.conflicts });
    if (e.status) return res.status(e.status).json({ error: e.message });
    errorCtx({ eventId }, 'create hold error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/holds/:id', requireAuth, async (req, res) => {
  const holdId = req.params.id;
  try {
    await withTransaction(async (client) => {
      const { rows } = await client.query('SELECT * FROM hold WHERE id=$1 FOR UPDATE', [holdId]);
      const hold = rows[0];
      if (!hold) return; // idempotent
      // release seats
      await client.query(
        `UPDATE seat_status SET status='AVAILABLE', hold_id=NULL, version=version+1 WHERE event_id=$1 AND hold_id=$2`,
        [hold.event_id, holdId]
      );
      await client.query('DELETE FROM hold WHERE id=$1', [holdId]);
      // emit SeatReleased
      for (const s of hold.seats) {
        publishEvent(hold.event_id, 'SeatReleased', { seatId: s, holdId });
        logCtx({ eventId: hold.event_id, holdId, seatId: s }, 'SeatReleased');
      }
    });
    res.json({ ok: true });
  } catch (e) {
    errorCtx({ holdId }, 'release hold error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
