import pool from "../db/pool.js";
import {
  ValidationError,
  NotFoundError,
  ConflictError,
  UnprocessableError,
} from "../middleware/errors.js";

const HOLD_TTL_MINUTES = parseInt(process.env.HOLD_TTL_MINUTES) || 8;
const MAX_SEATS_PER_ORDER = 6;
const MAX_SEATS_PER_USER_EVENT = 8;

export const createHold = async (
  eventId,
  userId,
  seatIds,
  queueToken = null
) => {
  if (!seatIds || !Array.isArray(seatIds) || seatIds.length === 0) {
    throw new ValidationError("Seat IDs are required");
  }

  if (seatIds.length > MAX_SEATS_PER_ORDER) {
    throw new ValidationError(`Maximum ${MAX_SEATS_PER_ORDER} seats per order`);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Check if event exists and get details
    const eventResult = await client.query(
      "SELECT id, status, high_demand FROM events WHERE id = $1",
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      throw new NotFoundError("Event not found");
    }

    const event = eventResult.rows[0];

    if (event.status === "AGOTADO") {
      throw new UnprocessableError("Event is sold out");
    }

    // Check queue token for high demand events
    if (event.high_demand) {
      if (!queueToken) {
        throw new ValidationError("Queue token required for high demand event");
      }

      const queueResult = await client.query(
        `SELECT id, admitted_at, expires_at 
         FROM queue_entries 
         WHERE event_id = $1 AND user_id = $2 AND queue_token = $3`,
        [eventId, userId, queueToken]
      );

      if (queueResult.rows.length === 0) {
        throw new UnprocessableError("Invalid queue token");
      }

      const queueEntry = queueResult.rows[0];

      if (!queueEntry.admitted_at) {
        throw new UnprocessableError("Not yet admitted from queue");
      }

      if (new Date(queueEntry.expires_at) < new Date()) {
        throw new UnprocessableError("Queue token expired");
      }
    }

    // Check user's total seats for this event
    const userSeatsResult = await client.query(
      `SELECT COUNT(DISTINCT ss.seat_id) as seat_count
       FROM seat_statuses ss
       LEFT JOIN holds h ON ss.hold_id = h.id
       LEFT JOIN orders o ON ss.order_id = o.id
       WHERE ss.event_id = $1 
         AND ss.status IN ('HELD', 'SOLD')
         AND (h.user_id = $2 OR o.user_id = $2)`,
      [eventId, userId]
    );

    const currentSeats = parseInt(userSeatsResult.rows[0].seat_count) || 0;
    if (currentSeats + seatIds.length > MAX_SEATS_PER_USER_EVENT) {
      throw new ValidationError(
        `Maximum ${MAX_SEATS_PER_USER_EVENT} seats per user for this event`
      );
    }

    // Lock and check seats atomically
    const lockResult = await client.query(
      `SELECT ss.id, ss.seat_id, ss.status, ss.version,
              s.section, s.row_number, s.seat_number
       FROM seat_statuses ss
       JOIN seats s ON ss.seat_id = s.id
       WHERE ss.event_id = $1 AND ss.seat_id = ANY($2)
       FOR UPDATE`,
      [eventId, seatIds]
    );

    if (lockResult.rows.length !== seatIds.length) {
      throw new NotFoundError("One or more seats not found");
    }

    // Check if all seats are available
    const conflicting = lockResult.rows.filter(
      (row) => row.status !== "AVAILABLE"
    );
    if (conflicting.length > 0) {
      throw new ConflictError(
        "Some seats are no longer available",
        conflicting.map((s) => ({
          seatId: s.seat_id,
          section: s.section,
          row: s.row_number,
          seat: s.seat_number,
          status: s.status,
        }))
      );
    }

    // Create hold
    const expiresAt = new Date(Date.now() + HOLD_TTL_MINUTES * 60 * 1000);
    const holdResult = await client.query(
      `INSERT INTO holds (event_id, user_id, seat_ids, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, event_id, user_id, seat_ids, expires_at, created_at`,
      [eventId, userId, seatIds, expiresAt]
    );

    const hold = holdResult.rows[0];

    // Update seat statuses
    await client.query(
      `UPDATE seat_statuses
       SET status = 'HELD', hold_id = $1, version = version + 1, updated_at = NOW()
       WHERE event_id = $2 AND seat_id = ANY($3)`,
      [hold.id, eventId, seatIds]
    );

    // Get seat details
    const seatsResult = await client.query(
      `SELECT s.id, s.section, s.row_number, s.seat_number, pt.price
       FROM seats s
       JOIN price_tiers pt ON pt.event_id = $1 AND pt.section = s.section
       WHERE s.id = ANY($2)`,
      [eventId, seatIds]
    );

    await client.query("COMMIT");

    return {
      holdId: hold.id,
      expiresAt: hold.expires_at,
      seats: seatsResult.rows,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const releaseHold = async (holdId, userId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Get hold
    const holdResult = await client.query(
      "SELECT id, event_id, user_id, seat_ids FROM holds WHERE id = $1",
      [holdId]
    );

    if (holdResult.rows.length === 0) {
      throw new NotFoundError("Hold not found");
    }

    const hold = holdResult.rows[0];

    // Check ownership
    if (hold.user_id !== userId) {
      throw new ValidationError("Not authorized to release this hold");
    }

    // Check if any order exists for this hold
    const orderResult = await client.query(
      "SELECT id, status FROM orders WHERE hold_id = $1",
      [holdId]
    );

    if (orderResult.rows.length > 0 && orderResult.rows[0].status === "PAID") {
      throw new UnprocessableError("Cannot release hold for paid order");
    }

    // Release seats
    await client.query(
      `UPDATE seat_statuses
       SET status = 'AVAILABLE', hold_id = NULL, version = version + 1, updated_at = NOW()
       WHERE hold_id = $1 AND status = 'HELD'`,
      [holdId]
    );

    // Delete hold
    await client.query("DELETE FROM holds WHERE id = $1", [holdId]);

    await client.query("COMMIT");

    return { success: true, releasedSeats: hold.seat_ids.length };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const cleanupExpiredHolds = async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Find expired holds
    const expiredResult = await client.query(
      `SELECT id, event_id, seat_ids FROM holds WHERE expires_at < NOW()`
    );

    const expiredHolds = expiredResult.rows;

    if (expiredHolds.length === 0) {
      await client.query("COMMIT");
      return { cleaned: 0, seats: [] };
    }

    const holdIds = expiredHolds.map((h) => h.id);

    // Release seats
    await client.query(
      `UPDATE seat_statuses
       SET status = 'AVAILABLE', hold_id = NULL, version = version + 1, updated_at = NOW()
       WHERE hold_id = ANY($1) AND status = 'HELD'`,
      [holdIds]
    );

    // Mark pending orders as expired
    await client.query(
      `UPDATE orders
       SET status = 'EXPIRED'
       WHERE hold_id = ANY($1) AND status = 'PENDING'`,
      [holdIds]
    );

    // Delete expired holds
    await client.query("DELETE FROM holds WHERE id = ANY($1)", [holdIds]);

    await client.query("COMMIT");

    return {
      cleaned: expiredHolds.length,
      seats: expiredHolds.flatMap((h) => h.seat_ids),
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const getHold = async (holdId, userId) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT h.id, h.event_id, h.user_id, h.seat_ids, h.expires_at, h.created_at,
              e.name as event_name
       FROM holds h
       JOIN events e ON h.event_id = e.id
       WHERE h.id = $1 AND h.user_id = $2`,
      [holdId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError("Hold not found");
    }

    return result.rows[0];
  } finally {
    client.release();
  }
};
