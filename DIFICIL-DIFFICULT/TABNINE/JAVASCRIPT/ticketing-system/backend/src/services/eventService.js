const pool = require("../config/database");

class EventService {
  async getEvents() {
    const client = await pool.connect();

    try {
      const result = await client.query(`
        SELECT 
          e.id,
          e.name,
          e.start_at,
          e.status,
          e.high_demand,
          v.name as venue_name,
          COUNT(CASE WHEN ss.status = 'AVAILABLE' THEN 1 END)::int as available_seats,
          COUNT(ss.id)::int as total_seats
        FROM events e
        JOIN venues v ON e.venue_id = v.id
        LEFT JOIN seat_status ss ON e.id = ss.event_id
        GROUP BY e.id, v.name
        ORDER BY e.start_at ASC
      `);

      return result.rows;
    } finally {
      client.release();
    }
  }

  async getEventById(eventId) {
    const client = await pool.connect();

    try {
      const result = await client.query(
        `
        SELECT 
          e.id,
          e.name,
          e.start_at,
          e.status,
          e.high_demand,
          e.venue_id,
          v.name as venue_name,
          v.layout,
          COUNT(ss.id)::int as total_seats
        FROM events e
        JOIN venues v ON e.venue_id = v.id
        LEFT JOIN seat_status ss ON e.id = ss.event_id
        WHERE e.id = $1
        GROUP BY e.id, v.name, v.layout
      `,
        [eventId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const event = result.rows[0];

      // Get price tiers
      const pricesResult = await client.query(
        "SELECT section, price FROM price_tiers WHERE event_id = $1",
        [eventId]
      );

      event.prices = pricesResult.rows.reduce((acc, row) => {
        acc[row.section] = parseFloat(row.price);
        return acc;
      }, {});

      return event;
    } finally {
      client.release();
    }
  }

  async getEventSeats(eventId) {
    const client = await pool.connect();

    try {
      const result = await client.query(
        `
        SELECT 
          s.id,
          s.section,
          s.row,
          s.number,
          ss.status,
          COALESCE(pt.price, 0) as price
        FROM seats s
        JOIN seat_status ss ON s.id = ss.seat_id AND ss.event_id = $1
        LEFT JOIN price_tiers pt ON ss.event_id = pt.event_id AND s.section = pt.section
        ORDER BY s.section, s.row, CAST(s.number AS INTEGER)
      `,
        [eventId]
      );

      return result.rows;
    } catch (error) {
      console.error("Error in getEventSeats:", error);
      throw error;
    } finally {
      client.release();
    }
  }

  async updateEventStatus(eventId, status) {
    const client = await pool.connect();

    try {
      await client.query("UPDATE events SET status = $1 WHERE id = $2", [
        status,
        eventId,
      ]);
    } finally {
      client.release();
    }
  }

  async createEvent(
    venueId,
    name,
    startAt,
    highDemand,
    priceTiers,
    totalSeats
  ) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Create event
      const eventResult = await client.query(
        `
        INSERT INTO events (venue_id, name, start_at, status, high_demand)
        VALUES ($1, $2, $3, 'EN_VENTA', $4)
        RETURNING id
      `,
        [venueId, name, startAt, highDemand]
      );

      const eventId = eventResult.rows[0].id;

      // Create price tiers
      const tiersArray = Array.isArray(priceTiers)
        ? priceTiers
        : Object.keys(priceTiers).map((section) => ({
            section,
            price: priceTiers[section],
          }));

      for (const tier of tiersArray) {
        await client.query(
          `
          INSERT INTO price_tiers (event_id, section, price)
          VALUES ($1, $2, $3)
        `,
          [eventId, tier.section, tier.price]
        );
      }

      // Distribute seats by section: VIP 20%, GENERAL 50%, BALCONY 30%
      const vipSeats = Math.floor(totalSeats * 0.2);
      const generalSeats = Math.floor(totalSeats * 0.5);
      const balconySeats = totalSeats - vipSeats - generalSeats; // Remaining to ensure total

      // Get seats from venue and limit to totalSeats
      const seatsResult = await client.query(
        `
        SELECT id, section
        FROM seats
        WHERE venue_id = $1
        ORDER BY section, CAST(row AS INTEGER), CAST(number AS INTEGER)
      `,
        [venueId]
      );

      const seatsBySection = { VIP: [], GENERAL: [], BALCONY: [] };
      for (const seat of seatsResult.rows) {
        if (seatsBySection[seat.section]) {
          seatsBySection[seat.section].push(seat.id);
        }
      }

      // Create seat status for distributed seats
      const seatIdsToInsert = [];
      seatIdsToInsert.push(...seatsBySection.VIP.slice(0, vipSeats));
      seatIdsToInsert.push(...seatsBySection.GENERAL.slice(0, generalSeats));
      seatIdsToInsert.push(...seatsBySection.BALCONY.slice(0, balconySeats));

      for (const seatId of seatIdsToInsert) {
        await client.query(
          `
          INSERT INTO seat_status (event_id, seat_id, status)
          VALUES ($1, $2, 'AVAILABLE')
        `,
          [eventId, seatId]
        );
      }

      await client.query("COMMIT");

      return eventId;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async updateEvent(eventId, updateData) {
    const client = await pool.connect();

    try {
      const { name, startAt, highDemand } = updateData;

      const result = await client.query(
        `
        UPDATE events 
        SET 
          name = $1,
          start_at = $2,
          high_demand = $3,
          updated_at = NOW()
        WHERE id = $4
        RETURNING id
      `,
        [name, startAt, highDemand, eventId]
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  async deleteEvent(eventId) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      // Delete related records first
      await client.query("DELETE FROM holds WHERE event_id = $1", [eventId]);
      await client.query("DELETE FROM seat_status WHERE event_id = $1", [
        eventId,
      ]);
      await client.query("DELETE FROM price_tiers WHERE event_id = $1", [
        eventId,
      ]);

      // Delete the event
      const result = await client.query(
        "DELETE FROM events WHERE id = $1 RETURNING id",
        [eventId]
      );

      await client.query("COMMIT");

      return result.rows.length > 0;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = new EventService();
