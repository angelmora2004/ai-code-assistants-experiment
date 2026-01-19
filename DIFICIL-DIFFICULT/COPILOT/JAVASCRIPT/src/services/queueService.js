import pool from '../db/pool.js';
import { ValidationError, NotFoundError, UnprocessableError } from '../middleware/errors.js';
import { v4 as uuidv4 } from 'uuid';

const QUEUE_ADMISSION_RATE = parseInt(process.env.QUEUE_ADMISSION_RATE_PER_SECOND) || 10;
const QUEUE_TOKEN_TTL_MINUTES = parseInt(process.env.QUEUE_TOKEN_TTL_MINUTES) || 15;

export const enterQueue = async (eventId, userId) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Check if event exists and is high demand
    const eventResult = await client.query(
      'SELECT id, high_demand, status FROM events WHERE id = $1',
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      throw new NotFoundError('Event not found');
    }

    const event = eventResult.rows[0];

    if (!event.high_demand) {
      throw new ValidationError('Event does not require queue');
    }

    if (event.status === 'AGOTADO') {
      throw new UnprocessableError('Event is sold out');
    }

    // Check if user already in queue
    const existingResult = await client.query(
      'SELECT id, position, admitted_at, queue_token FROM queue_entries WHERE event_id = $1 AND user_id = $2',
      [eventId, userId]
    );

    if (existingResult.rows.length > 0) {
      const existing = existingResult.rows[0];
      await client.query('COMMIT');
      return {
        queueId: existing.id,
        position: existing.position,
        admitted: !!existing.admitted_at,
        queueToken: existing.queue_token
      };
    }

    // Get next position
    const positionResult = await client.query(
      'SELECT COALESCE(MAX(position), 0) + 1 as next_position FROM queue_entries WHERE event_id = $1',
      [eventId]
    );

    const position = positionResult.rows[0].next_position;
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create queue entry
    const queueResult = await client.query(
      `INSERT INTO queue_entries (event_id, user_id, position, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING id, position`,
      [eventId, userId, position, expiresAt]
    );

    await client.query('COMMIT');

    return {
      queueId: queueResult.rows[0].id,
      position: queueResult.rows[0].position,
      admitted: false,
      queueToken: null
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const getQueueStatus = async (queueId, userId) => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `SELECT id, event_id, user_id, position, admitted_at, queue_token, expires_at
       FROM queue_entries
       WHERE id = $1 AND user_id = $2`,
      [queueId, userId]
    );

    if (result.rows.length === 0) {
      throw new NotFoundError('Queue entry not found');
    }

    const entry = result.rows[0];

    // Check if expired
    if (entry.queue_token && new Date(entry.expires_at) < new Date()) {
      return {
        queueId: entry.id,
        position: entry.position,
        admitted: false,
        expired: true
      };
    }

    return {
      queueId: entry.id,
      position: entry.position,
      admitted: !!entry.admitted_at,
      queueToken: entry.queue_token,
      expiresAt: entry.queue_token ? entry.expires_at : null
    };
  } finally {
    client.release();
  }
};

export const admitFromQueue = async (eventId, batchSize = QUEUE_ADMISSION_RATE) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get next batch to admit
    const result = await client.query(
      `SELECT id, user_id, position
       FROM queue_entries
       WHERE event_id = $1 AND admitted_at IS NULL
       ORDER BY position
       LIMIT $2
       FOR UPDATE SKIP LOCKED`,
      [eventId, batchSize]
    );

    if (result.rows.length === 0) {
      await client.query('COMMIT');
      return { admitted: 0 };
    }

    const queueIds = result.rows.map(r => r.id);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + QUEUE_TOKEN_TTL_MINUTES * 60 * 1000);

    // Generate tokens and admit
    const updates = result.rows.map(r => ({
      id: r.id,
      token: uuidv4()
    }));

    for (const update of updates) {
      await client.query(
        `UPDATE queue_entries
         SET admitted_at = $1, queue_token = $2, expires_at = $3
         WHERE id = $4`,
        [now, update.token, expiresAt, update.id]
      );
    }

    await client.query('COMMIT');

    return { admitted: updates.length, tokens: updates };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

export const cleanupExpiredQueue = async () => {
  const client = await pool.connect();
  try {
    const result = await client.query(
      `DELETE FROM queue_entries
       WHERE expires_at < NOW() AND admitted_at IS NOT NULL
       RETURNING id`
    );

    return { cleaned: result.rows.length };
  } finally {
    client.release();
  }
};
