import { Router } from 'express';
import { pool, withTransaction } from '../services/db.js';
import { v4 as uuidv4 } from 'uuid';
import { publishEvent } from './events.js';
import { logCtx, errorCtx } from '../services/logger.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// in-memory SSE for orders
global.orderSse = global.orderSse || new Map();

function publishOrder(orderId, type, data) {
  const set = global.orderSse.get(orderId);
  if (!set) return;
  const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) res.write(payload);
}

router.get('/orders/:id/stream', requireAuth, async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  const { id } = req.params;
  if (!global.orderSse.has(id)) global.orderSse.set(id, new Set());
  const set = global.orderSse.get(id);
  set.add(res);
  req.on('close', () => set.delete(res));
});

router.post('/orders', requireAuth, async (req, res) => {
  const { holdId } = req.body || {};
  const idem = req.get('X-Idempotency-Key');
  if (!holdId) return res.status(400).json({ error: 'holdId required' });
  if (!idem) return res.status(400).json({ error: 'X-Idempotency-Key required' });

  try {
    const order = await withTransaction(async (client) => {
      // find hold
      const { rows: holds } = await client.query('SELECT * FROM hold WHERE id=$1 FOR UPDATE', [holdId]);
      const hold = holds[0];
      if (!hold) throw Object.assign(new Error('Hold not found'), { status: 404 });
      if (hold.user_id !== req.user.id) throw Object.assign(new Error('Forbidden'), { status: 403 });

      // idempotency
      const { rows: existing } = await client.query(
        'SELECT * FROM "order" WHERE user_id=$1 AND event_id=$2 AND idempotency_key=$3',
        [req.user.id, hold.event_id, idem]
      );
      if (existing[0]) return existing[0];

      // compute total
      const { rows: prices } = await client.query('SELECT section, price FROM price_tier WHERE event_id=$1', [
        hold.event_id,
      ]);
      const tierMap = new Map(prices.map((p) => [p.section, Number(p.price)]));
      const { rows: seatRows } = await client.query(
        `SELECT s.id, s.section FROM seat_status ss JOIN seat s ON s.id=ss.seat_id WHERE ss.event_id=$1 AND ss.hold_id=$2`,
        [hold.event_id, holdId]
      );
      const total = seatRows.reduce((sum, r) => sum + (tierMap.get(r.section) || 0), 0);

      const orderId = uuidv4();
      const nowIso = new Date().toISOString();
      const { rows } = await client.query(
        `INSERT INTO "order" (id, user_id, event_id, total, status, idempotency_key, hold_id, created_at)
         VALUES ($1,$2,$3,$4,'PENDING',$5,$6,$7) RETURNING *`,
        [orderId, req.user.id, hold.event_id, total, idem, holdId, nowIso]
      );

      await client.query(
        `INSERT INTO payment_attempt (id, order_id, status, created_at) VALUES ($1,$2,'INIT',$3)`,
        [uuidv4(), orderId, nowIso]
      );

      return rows[0];
    });

    // enqueue simulated async payment
    simulatePayment(order).catch((e) => errorCtx({ orderId: order.id }, 'payment simulation error', e));
    res.status(201).json(sanitizeOrder(order));
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    errorCtx({}, 'create order error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/orders/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query('SELECT * FROM "order" WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  const order = rows[0];
  if (!order) return res.status(404).json({ error: 'Not found' });
  res.json(sanitizeOrder(order));
});

async function simulatePayment(order) {
  publishOrder(order.id, 'PaymentProcessing', { orderId: order.id });
  logCtx({ orderId: order.id }, 'PaymentProcessing');
  await withTransaction(async (client) => {
    await client.query('UPDATE payment_attempt SET status=\'PROCESSING\' WHERE order_id=$1', [order.id]);
  });

  // Forced outcome support via env PAYMENT_FORCE_OUTCOME=(success|fail|skip)
  const forced = (process.env.PAYMENT_FORCE_OUTCOME || '').toLowerCase();
  let succeed;
  if (forced === 'success') succeed = true;
  else if (forced === 'fail') succeed = false;
  else if (forced === 'skip') {
    // Leave order pending so that hold TTL may expire it
    publishOrder(order.id, 'PaymentProcessing', { orderId: order.id, skipped: true });
    return;
  } else {
    succeed = Math.random() < 0.8; // default probability
  }
  await new Promise((r) => setTimeout(r, 1500));

  if (succeed) {
    await withTransaction(async (client) => {
      // lock hold
      const { rows: holdRows } = await client.query('SELECT * FROM hold WHERE id=$1 FOR UPDATE', [order.hold_id]);
      const hold = holdRows[0];
      if (!hold) throw Object.assign(new Error('Hold missing'), { status: 422 });
      // verify seats still HELD
      const { rows: seats } = await client.query(
        `SELECT seat_id FROM seat_status WHERE event_id=$1 AND hold_id=$2 AND status='HELD' FOR UPDATE`,
        [order.event_id, hold.id]
      );
      if (seats.length !== hold.seats.length) throw Object.assign(new Error('Hold seat mismatch'), { status: 422 });
      // atomically set SOLD
      const { rowCount } = await client.query(
        `UPDATE seat_status SET status='SOLD', order_id=$3, hold_id=NULL, version=version+1
         WHERE event_id=$1 AND hold_id=$2 AND status='HELD'`,
        [order.event_id, hold.id, order.id]
      );
      if (rowCount !== hold.seats.length) throw Object.assign(new Error('Partial sell mismatch'), { status: 422 });
      // delete hold
      await client.query('DELETE FROM hold WHERE id=$1', [hold.id]);
      await client.query(`UPDATE "order" SET status='PAID', paid_at=$2 WHERE id=$1`, [order.id, new Date().toISOString()]);
      await client.query(`UPDATE payment_attempt SET status='SUCCESS' WHERE order_id=$1`, [order.id]);
      // emit SeatSold per seat
      for (const s of hold.seats) {
        publishEvent(order.event_id, 'SeatSold', { seatId: s, orderId: order.id });
        logCtx({ eventId: order.event_id, orderId: order.id, seatId: s }, 'SeatSold');
      }
      // check if sold out: update event status too
      const { rows: count } = await client.query(
        `SELECT count(*)::int as c FROM seat_status WHERE event_id=$1 AND status!='SOLD'`,
        [order.event_id]
      );
      if (count[0].c === 0) {
        await client.query('UPDATE event SET status=\'AGOTADO\' WHERE id=$1', [order.event_id]);
        publishEvent(order.event_id, 'EventSoldOut', { eventId: order.event_id });
      }
    });
    publishOrder(order.id, 'PaymentSucceeded', { orderId: order.id });
    logCtx({ orderId: order.id }, 'PaymentSucceeded');
  } else {
    await withTransaction(async (client) => {
      await client.query(`UPDATE payment_attempt SET status='FAIL' WHERE order_id=$1`, [order.id]);
      // lock & release hold
      const { rows: holdRows } = await client.query('SELECT * FROM hold WHERE id=$1 FOR UPDATE', [order.hold_id]);
      const hold = holdRows[0];
      if (hold) {
        await client.query(
          `UPDATE seat_status SET status='AVAILABLE', hold_id=NULL, version=version+1 WHERE event_id=$1 AND hold_id=$2`,
          [order.event_id, hold.id]
        );
        await client.query('DELETE FROM hold WHERE id=$1', [hold.id]);
        for (const s of hold.seats) {
          publishEvent(order.event_id, 'SeatReleased', { seatId: s, holdId: hold.id });
          logCtx({ eventId: order.event_id, orderId: order.id, seatId: s }, 'SeatReleasedPaymentFail');
        }
      }
      await client.query(`UPDATE "order" SET status='FAILED' WHERE id=$1`, [order.id]);
    });
    publishOrder(order.id, 'PaymentFailed', { orderId: order.id });
    logCtx({ orderId: order.id }, 'PaymentFailed');
  }
}

function sanitizeOrder(o) {
  return {
    id: o.id,
    userId: o.user_id,
    eventId: o.event_id,
    total: Number(o.total),
    status: o.status,
    idempotencyKey: o.idempotency_key,
    holdId: o.hold_id || null,
    createdAt: new Date(o.created_at).toISOString(),
    paidAt: o.paid_at ? new Date(o.paid_at).toISOString() : null,
  };
}

export default router;
