import { Router } from 'express';
import { pool } from '../services/db.js';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

global.queueSse = global.queueSse || new Map();

router.post('/events/:eventId/enter', requireAuth, async (req, res) => {
  const { eventId } = req.params;
  const { rows: evs } = await pool.query('SELECT id, high_demand FROM event WHERE id=$1', [eventId]);
  const ev = evs[0];
  if (!ev) return res.status(404).json({ error: 'Event not found' });

  // position = 1 + max(position)
  const { rows: posRows } = await pool.query(
    'SELECT COALESCE(MAX(position), 0)+1 AS pos FROM queue_entry WHERE event_id=$1',
    [eventId]
  );
  const position = Number(posRows[0].pos);
  const id = uuidv4();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  await pool.query(
    'INSERT INTO queue_entry (id, event_id, user_id, position, expires_at) VALUES ($1,$2,$3,$4,$5)',
    [id, eventId, req.user.id, position, expiresAt]
  );

  res.status(201).json({ queueId: id, position });
});

router.get('/:id/stream', requireAuth, async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const { id } = req.params;
  if (!global.queueSse.has(id)) global.queueSse.set(id, new Set());
  const set = global.queueSse.get(id);
  set.add(res);

  // initial snapshot
  const { rows } = await pool.query('SELECT position, admitted_at FROM queue_entry WHERE id=$1', [id]);
  if (rows[0]) {
    res.write(`event: QueueUpdate\ndata: ${JSON.stringify({ position: rows[0].position, admitted: !!rows[0].admitted_at })}\n\n`);
  } else {
    res.write(`event: QueueUpdate\ndata: ${JSON.stringify({ position: null, admitted: false })}\n\n`);
  }

  req.on('close', () => set.delete(res));
});

export default router;
