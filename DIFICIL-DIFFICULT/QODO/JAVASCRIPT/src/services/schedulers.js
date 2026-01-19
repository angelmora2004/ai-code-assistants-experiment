import { pool, withTransaction } from './db.js';
import { publishEvent } from '../routes/events.js';
import { logCtx, errorCtx } from './logger.js';

function nowIso() { return new Date().toISOString(); }

function publishOrder(orderId, type, data) {
  const set = global.orderSse?.get(orderId);
  if (!set) return;
  const payload = `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of set) res.write(payload);
}

export function startSchedulers(server) {
  const holdIntervalMs = 5_000;
  const queueIntervalMs = 1_000;

  // Expire holds
  setInterval(async () => {
    try {
      await withTransaction(async (client) => {
        const { rows: expired } = await client.query(
          `SELECT * FROM hold WHERE expires_at <= NOW() AT TIME ZONE 'UTC' FOR UPDATE SKIP LOCKED`
        );
        for (const h of expired) {
          await client.query(
            `UPDATE seat_status SET status='AVAILABLE', hold_id=NULL, version=version+1 WHERE event_id=$1 AND hold_id=$2`,
            [h.event_id, h.id]
          );
          // expire related pending order (only those referencing this hold)
          const { rows: pending } = await client.query(
            `SELECT id FROM "order" WHERE event_id=$1 AND hold_id=$2 AND status='PENDING'`,
            [h.event_id, h.id]
          );
          for (const o of pending) {
            await client.query(`UPDATE "order" SET status='EXPIRED' WHERE id=$1`, [o.id]);
            publishOrder(o.id, 'OrderExpired', { orderId: o.id });
            logCtx({ orderId: o.id, holdId: h.id, eventId: h.event_id }, 'OrderExpiredTTL');
          }
          await client.query('DELETE FROM hold WHERE id=$1', [h.id]);
          for (const s of h.seats) {
            publishEvent(h.event_id, 'SeatReleased', { seatId: s, holdId: h.id });
            logCtx({ eventId: h.event_id, holdId: h.id, seatId: s }, 'SeatReleasedTTL');
          }
        }
      });
    } catch (e) {
      errorCtx({}, 'expire holds error', e);
    }
  }, holdIntervalMs);

  // Admit queue entries
  setInterval(async () => {
    const rate = Math.max(0, parseInt(process.env.QUEUE_ADMISSION_RATE || '5', 10));
    if (!rate) return;
    try {
      await withTransaction(async (client) => {
        // select events that are high_demand and have queue entries not admitted
        const { rows: evs } = await client.query(
          `SELECT DISTINCT event_id FROM queue_entry WHERE admitted_at IS NULL ORDER BY event_id`
        );
        for (const ev of evs) {
          const { rows: batch } = await client.query(
            `SELECT * FROM queue_entry WHERE event_id=$1 AND admitted_at IS NULL ORDER BY position ASC LIMIT $2 FOR UPDATE SKIP LOCKED`,
            [ev.event_id, rate]
          );
          for (const qe of batch) {
            await client.query("UPDATE queue_entry SET admitted_at=NOW() AT TIME ZONE 'UTC' WHERE id=$1", [qe.id]);
            // send SSE to queue stream
            const set = global.queueSse?.get(qe.id);
            if (set) {
              const payload = `event: QueueUpdate\ndata: ${JSON.stringify({ position: 0, admitted: true })}\n\n`;
              for (const res of set) res.write(payload);
              logCtx({ queueEntryId: qe.id, eventId: qe.event_id }, 'QueueAdmitted');
            }
          }
        }
      });
    } catch (e) {
      errorCtx({}, 'queue admit error', e);
    }
  }, queueIntervalMs);

  server.on('close', () => {
    logCtx({}, 'scheduler server closing');
  });
}
