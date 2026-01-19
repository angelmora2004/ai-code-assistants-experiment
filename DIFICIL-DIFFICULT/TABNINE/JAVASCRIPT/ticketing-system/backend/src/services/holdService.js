const pool = require("../config/database");
const { v4: uuidv4 } = require("uuid");

class HoldService {
  constructor() {
    this.HOLD_TTL_MINUTES = parseInt(process.env.HOLD_TTL_MINUTES || "8");
    this.MAX_SEATS_PER_ORDER = parseInt(process.env.MAX_SEATS_PER_ORDER || "6");
    this.MAX_SEATS_PER_USER_EVENT = parseInt(
      process.env.MAX_SEATS_PER_USER_EVENT || "8"
    );
  }

  async createHold(eventId, userId, seatIds, queueToken = null) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Validate seat count
      if (seatIds.length === 0 || seatIds.length > this.MAX_SEATS_PER_ORDER) {
        throw new Error(
          `Must select between 1 and ${this.MAX_SEATS_PER_ORDER} seats`
        );
      }

      // Check if event requires queue token
      const eventResult = await client.query(
        "SELECT high_demand FROM events WHERE id = $1",
        [eventId]
      );

      if (eventResult.rows.length === 0) {
        throw new Error("Event not found");
      }

      if (eventResult.rows[0].high_demand && queueToken) {
        // Verify queue token
        const queueResult = await client.query(
          `
          SELECT id, admitted_at, expires_at
          FROM queue_entries
          WHERE id = $1 AND user_id = $2 AND event_id = $3
        `,
          [queueToken, userId, eventId]
        );

        if (queueResult.rows.length === 0) {
          throw new Error("Invalid queue token");
        }

        const queueEntry = queueResult.rows[0];
        if (!queueEntry.admitted_at) {
          throw new Error("Not yet admitted from queue");
        }

        if (new Date(queueEntry.expires_at) < new Date()) {
          throw new Error("Queue token expired");
        }
      } else if (eventResult.rows[0].high_demand) {
        throw new Error("Queue token required for high demand event");
      }

      // Check user's total seats for this event
      const userSeatsResult = await client.query(
        `
        SELECT COUNT(*)::int as count
        FROM seat_status ss
        JOIN holds h ON ss.hold_id = h.id
        WHERE h.user_id = $1 AND h.event_id = $2 AND h.expires_at > NOW()
      `,
        [userId, eventId]
      );

      const currentUserSeats = userSeatsResult.rows[0].count;
      if (currentUserSeats + seatIds.length > this.MAX_SEATS_PER_USER_EVENT) {
        throw new Error(
          `Cannot hold more than ${this.MAX_SEATS_PER_USER_EVENT} seats per event`
        );
      }

      // Lock and check seat availability
      const seatsResult = await client.query(
        `
        SELECT ss.id, ss.seat_id, ss.status, ss.version
        FROM seat_status ss
        WHERE ss.event_id = $1 AND ss.seat_id = ANY($2)
        FOR UPDATE
      `,
        [eventId, seatIds]
      );

      if (seatsResult.rows.length !== seatIds.length) {
        throw new Error("Some seats not found");
      }

      // Check all seats are available
      const unavailableSeats = seatsResult.rows.filter(
        (s) => s.status !== "AVAILABLE"
      );
      if (unavailableSeats.length > 0) {
        const conflictIds = unavailableSeats.map((s) => s.seat_id);
        const error = new Error("Some seats are not available");
        error.conflictingSeats = conflictIds;
        error.statusCode = 409;
        throw error;
      }

      // Create hold
      const holdId = uuidv4();
      const expiresAt = new Date(
        Date.now() + this.HOLD_TTL_MINUTES * 60 * 1000
      );

      await client.query(
        `
        INSERT INTO holds (id, event_id, user_id, expires_at)
        VALUES ($1, $2, $3, $4)
      `,
        [holdId, eventId, userId, expiresAt]
      );

      // Update seat status
      for (const seat of seatsResult.rows) {
        await client.query(
          `
          UPDATE seat_status
          SET status = 'HELD', hold_id = $1, version = version + 1
          WHERE id = $2 AND version = $3
        `,
          [holdId, seat.id, seat.version]
        );
      }

      await client.query("COMMIT");

      // Get seat details
      const seatsDetailsResult = await client.query(
        `
        SELECT s.id, s.section, s.row, s.number, COALESCE(pt.price, 0) as price
        FROM seats s
        LEFT JOIN price_tiers pt ON pt.event_id = $1 AND pt.section = s.section
        WHERE s.id = ANY($2)
      `,
        [eventId, seatIds]
      );

      return {
        holdId,
        expiresAt: expiresAt.toISOString(),
        seats: seatsDetailsResult.rows,
      };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async releaseHold(holdId, userId) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Verify hold ownership
      const holdResult = await client.query(
        "SELECT event_id, user_id FROM holds WHERE id = $1",
        [holdId]
      );

      if (holdResult.rows.length === 0) {
        throw new Error("Hold not found");
      }

      if (holdResult.rows[0].user_id !== userId) {
        throw new Error("Unauthorized");
      }

      // Release seats
      await client.query(
        `
        UPDATE seat_status
        SET status = 'AVAILABLE', hold_id = NULL, version = version + 1
        WHERE hold_id = $1 AND status = 'HELD'
      `,
        [holdId]
      );

      // Delete hold
      await client.query("DELETE FROM holds WHERE id = $1", [holdId]);

      await client.query("COMMIT");

      return { eventId: holdResult.rows[0].event_id };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async releaseExpiredHolds() {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Find expired holds
      const expiredHolds = await client.query(`
        SELECT id, event_id FROM holds WHERE expires_at <= NOW()
      `);

      const releasedSeats = [];

      for (const hold of expiredHolds.rows) {
        // Get seats before releasing
        const seatsResult = await client.query(
          `
          SELECT seat_id FROM seat_status WHERE hold_id = $1
        `,
          [hold.id]
        );

        // Release seats
        await client.query(
          `
          UPDATE seat_status
          SET status = 'AVAILABLE', hold_id = NULL, version = version + 1
          WHERE hold_id = $1 AND status = 'HELD'
        `,
          [hold.id]
        );

        // Expire pending orders
        await client.query(
          `
          UPDATE orders
          SET status = 'EXPIRED'
          WHERE hold_id = $1 AND status = 'PENDING'
        `,
          [hold.id]
        );

        releasedSeats.push({
          eventId: hold.event_id,
          holdId: hold.id,
          seatIds: seatsResult.rows.map((r) => r.seat_id),
        });
      }

      // Delete expired holds
      await client.query("DELETE FROM holds WHERE expires_at <= NOW()");

      await client.query("COMMIT");

      return releasedSeats;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async getHoldById(holdId) {
    const client = await pool.connect();

    try {
      const result = await client.query(
        `
        SELECT h.id, h.event_id, h.user_id, h.expires_at, h.created_at,
               json_agg(json_build_object(
                 'id', s.id,
                 'section', s.section,
                 'row', s.row,
                 'number', s.number,
                 'price', pt.price
               )) as seats
        FROM holds h
        JOIN seat_status ss ON h.id = ss.hold_id
        JOIN seats s ON ss.seat_id = s.id
        JOIN price_tiers pt ON h.event_id = pt.event_id AND s.section = pt.section
        WHERE h.id = $1
        GROUP BY h.id
      `,
        [holdId]
      );

      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }
}

module.exports = new HoldService();
