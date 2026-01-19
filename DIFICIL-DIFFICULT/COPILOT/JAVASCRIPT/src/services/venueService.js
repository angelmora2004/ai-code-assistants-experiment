import pool from '../db/pool.js';
import { ValidationError, NotFoundError } from '../middleware/errors.js';

export const createVenue = async (name, layout) => {
  if (!name || !layout) {
    throw new ValidationError('Name and layout are required');
  }

  if (!layout.sections || !Array.isArray(layout.sections)) {
    throw new ValidationError('Layout must contain sections array');
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Create venue
    const venueResult = await client.query(
      `INSERT INTO venues (name, layout)
       VALUES ($1, $2)
       RETURNING id, name, layout, created_at`,
      [name, JSON.stringify(layout)]
    );

    const venue = venueResult.rows[0];

    // Create seats
    const seats = [];
    for (const section of layout.sections) {
      for (let row = 1; row <= section.rows; row++) {
        for (let seat = 1; seat <= section.seatsPerRow; seat++) {
          seats.push([
            venue.id,
            section.name,
            String.fromCharCode(64 + row), // A, B, C, etc.
            seat.toString()
          ]);
        }
      }
    }

    if (seats.length > 0) {
      const seatValues = seats.map((_, i) => 
        `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`
      ).join(',');

      await client.query(
        `INSERT INTO seats (venue_id, section, row_number, seat_number)
         VALUES ${seatValues}`,
        seats.flat()
      );
    }

    await client.query('COMMIT');
    return venue;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getVenues = async () => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT v.id, v.name, v.layout, v.created_at,
              COUNT(s.id) as total_seats
       FROM venues v
       LEFT JOIN seats s ON v.id = s.venue_id
       GROUP BY v.id
       ORDER BY v.created_at DESC`
    );

    return result.rows;
  } finally {
    client.release();
  }
};

export const getVenue = async (id) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT v.id, v.name, v.layout, v.created_at,
              COUNT(s.id) as total_seats
       FROM venues v
       LEFT JOIN seats s ON v.id = s.venue_id
       WHERE v.id = $1
       GROUP BY v.id`,
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Venue not found');
    }

    return result.rows[0];
  } finally {
    client.release();
  }
};

export const updateVenue = async (id, name, layout) => {
  if (!name && !layout) {
    throw new ValidationError('At least one field to update is required');
  }

  const client = await pool.connect();
  try {
    // Check if venue exists
    const existing = await client.query('SELECT id FROM venues WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      throw new NotFoundError('Venue not found');
    }

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (name) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }

    if (layout) {
      updates.push(`layout = $${paramCount++}`);
      values.push(JSON.stringify(layout));
    }

    values.push(id);

    const result = await client.query(
      `UPDATE venues SET ${updates.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, name, layout, created_at`,
      values
    );

    return result.rows[0];
  } finally {
    client.release();
  }
};

export const deleteVenue = async (id) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      'DELETE FROM venues WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Venue not found');
    }

    return { success: true };
  } finally {
    client.release();
  }
};
