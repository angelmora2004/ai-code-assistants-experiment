import pool from '../db/pool.js';
import { ValidationError, NotFoundError } from '../middleware/errors.js';

export const createEvent = async (venueId, name, startAt, highDemand, pricingTiers) => {
  if (!venueId || !name || !startAt) {
    throw new ValidationError('Venue ID, name, and start time are required');
  }

  if (!Array.isArray(pricingTiers) || pricingTiers.length === 0) {
    throw new ValidationError('Pricing tiers are required');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check venue exists
    const venueResult = await client.query(
      'SELECT id FROM venues WHERE id = $1',
      [venueId]
    );

    if (venueResult.rows.length === 0) {
      throw new NotFoundError('Venue not found');
    }

    // Create event
    const eventResult = await client.query(
      `INSERT INTO events (venue_id, name, start_at, status, high_demand)
       VALUES ($1, $2, $3, 'EN_VENTA', $4)
       RETURNING id, venue_id, name, start_at, status, high_demand, created_at`,
      [venueId, name, startAt, highDemand || false]
    );

    const event = eventResult.rows[0];

    // Create price tiers
    for (const tier of pricingTiers) {
      await client.query(
        `INSERT INTO price_tiers (event_id, section, price)
         VALUES ($1, $2, $3)`,
        [event.id, tier.section, tier.price]
      );
    }

    // Create seat statuses (all available initially)
    await client.query(
      `INSERT INTO seat_statuses (event_id, seat_id, status)
       SELECT $1, s.id, 'AVAILABLE'
       FROM seats s
       WHERE s.venue_id = $2`,
      [event.id, venueId]
    );

    await client.query('COMMIT');
    return event;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getEvents = async () => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT e.id, e.venue_id, e.name, e.start_at, e.status, e.high_demand, e.created_at,
              v.name as venue_name,
              COUNT(DISTINCT ss.seat_id) as total_seats,
              COUNT(DISTINCT ss.seat_id) FILTER (WHERE ss.status = 'AVAILABLE') as available_seats,
              COUNT(DISTINCT ss.seat_id) FILTER (WHERE ss.status = 'SOLD') as sold_seats
       FROM events e
       JOIN venues v ON e.venue_id = v.id
       LEFT JOIN seat_statuses ss ON e.id = ss.event_id
       GROUP BY e.id, v.name
       ORDER BY e.start_at ASC`
    );

    return result.rows;
  } finally {
    client.release();
  }
};

export const getEvent = async (id) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT e.id, e.venue_id, e.name, e.start_at, e.status, e.high_demand, e.created_at,
              v.name as venue_name, v.layout
       FROM events e
       JOIN venues v ON e.venue_id = v.id
       WHERE e.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Event not found');
    }

    const event = result.rows[0];

    // Get pricing tiers
    const pricingResult = await client.query(
      'SELECT section, price FROM price_tiers WHERE event_id = $1',
      [id]
    );

    event.pricing = pricingResult.rows;

    // Get seat statistics
    const statsResult = await client.query(
      `SELECT 
         COUNT(*) as total_seats,
         COUNT(*) FILTER (WHERE status = 'AVAILABLE') as available_seats,
         COUNT(*) FILTER (WHERE status = 'HELD') as held_seats,
         COUNT(*) FILTER (WHERE status = 'SOLD') as sold_seats
       FROM seat_statuses
       WHERE event_id = $1`,
      [id]
    );

    event.seatStats = statsResult.rows[0];

    return event;
  } finally {
    client.release();
  }
};

export const updateEvent = async (id, updates) => {
  const allowedFields = ['name', 'start_at', 'status', 'high_demand'];
  const updateFields = Object.keys(updates).filter(k => allowedFields.includes(k));
  const hasPricingTiers = updates.pricingTiers && Array.isArray(updates.pricingTiers);

  if (updateFields.length === 0 && !hasPricingTiers) {
    throw new ValidationError('No valid fields to update');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Update event fields
    if (updateFields.length > 0) {
      const setParts = [];
      const values = [];
      let paramCount = 1;

      for (const field of updateFields) {
        setParts.push(`${field} = $${paramCount++}`);
        values.push(updates[field]);
      }

      values.push(id);

      const result = await client.query(
        `UPDATE events SET ${setParts.join(', ')}
         WHERE id = $${paramCount}
         RETURNING id, venue_id, name, start_at, status, high_demand, created_at`,
        values
      );

      if (result.rows.length === 0) {
        throw new NotFoundError('Event not found');
      }
    }

    // Update pricing tiers if provided
    if (hasPricingTiers) {
      // Delete existing pricing tiers
      await client.query('DELETE FROM price_tiers WHERE event_id = $1', [id]);

      // Insert new pricing tiers
      for (const tier of updates.pricingTiers) {
        await client.query(
          `INSERT INTO price_tiers (event_id, section, price)
           VALUES ($1, $2, $3)`,
          [id, tier.section, tier.price]
        );
      }
    }

    await client.query('COMMIT');

    // Return updated event
    const result = await client.query(
      `SELECT id, venue_id, name, start_at, status, high_demand, created_at
       FROM events WHERE id = $1`,
      [id]
    );

    return result.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (id) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'DELETE FROM events WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Event not found');
    }

    return { success: true };
  } finally {
    client.release();
  }
};

export const getEventSeats = async (eventId) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT s.id, s.section, s.row_number, s.seat_number,
              ss.status, pt.price
       FROM seats s
       JOIN seat_statuses ss ON s.id = ss.seat_id AND ss.event_id = $1
       JOIN price_tiers pt ON pt.event_id = $1 AND pt.section = s.section
       ORDER BY s.section, s.row_number, s.seat_number`,
      [eventId]
    );

    return result.rows;
  } finally {
    client.release();
  }
};
