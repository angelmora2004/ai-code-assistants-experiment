const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class QueueService {
  constructor() {
    this.ADMISSION_RATE = parseInt(process.env.QUEUE_ADMISSION_RATE || '10');
    this.BATCH_INTERVAL = parseInt(process.env.QUEUE_BATCH_INTERVAL_MS || '1000');
    this.QUEUE_TOKEN_TTL_MINUTES = 15;
    this.admissionIntervals = new Map();
  }
  
  async enterQueue(eventId, userId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check if event exists and is high demand
      const eventResult = await client.query(
        'SELECT id, high_demand FROM events WHERE id = $1',
        [eventId]
      );
      
      if (eventResult.rows.length === 0) {
        throw new Error('Event not found');
      }
      
      if (!eventResult.rows[0].high_demand) {
        throw new Error('Event does not require queue');
      }
      
      // Check if user already in queue
      const existingEntry = await client.query(`
        SELECT id, position, admitted_at, expires_at
        FROM queue_entries
        WHERE event_id = $1 AND user_id = $2
      `, [eventId, userId]);
      
      if (existingEntry.rows.length > 0) {
        const entry = existingEntry.rows[0];
        
        // If already admitted and not expired, return existing
        if (entry.admitted_at && new Date(entry.expires_at) > new Date()) {
          await client.query('COMMIT');
          return {
            queueId: entry.id,
            position: entry.position,
            admitted: true
          };
        }
        
        // If not admitted, return position
        if (!entry.admitted_at) {
          await client.query('COMMIT');
          return {
            queueId: entry.id,
            position: entry.position,
            admitted: false
          };
        }
      }
      
      // Get next position
      const positionResult = await client.query(`
        SELECT COALESCE(MAX(position), 0) + 1 as next_position
        FROM queue_entries
        WHERE event_id = $1
      `, [eventId]);
      
      const position = positionResult.rows[0].next_position;
      
      // Create queue entry
      const queueId = uuidv4();
      const expiresAt = new Date(Date.now() + this.QUEUE_TOKEN_TTL_MINUTES * 60 * 1000);
      
      await client.query(`
        INSERT INTO queue_entries (id, event_id, user_id, position, expires_at)
        VALUES ($1, $2, $3, $4, $5)
      `, [queueId, eventId, userId, position, expiresAt]);
      
      await client.query('COMMIT');
      
      // Start admission process if not already running
      this.startAdmissionProcess(eventId);
      
      return {
        queueId,
        position,
        admitted: false
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  
  async getQueueStatus(queueId, userId) {
    const client = await pool.connect();
    
    try {
      const result = await client.query(`
        SELECT id, event_id, user_id, position, admitted_at, expires_at
        FROM queue_entries
        WHERE id = $1
      `, [queueId]);
      
      if (result.rows.length === 0) {
        return null;
      }
      
      const entry = result.rows[0];
      
      if (entry.user_id !== userId) {
        throw new Error('Unauthorized');
      }
      
      return {
        queueId: entry.id,
        position: entry.position,
        admitted: !!entry.admitted_at,
        expiresAt: entry.expires_at
      };
    } finally {
      client.release();
    }
  }
  
  startAdmissionProcess(eventId) {
    // Don't start if already running
    if (this.admissionIntervals.has(eventId)) {
      return;
    }
    
    const interval = setInterval(async () => {
      try {
        await this.admitNextBatch(eventId);
      } catch (error) {
        console.error(`Error in admission process for event ${eventId}:`, error);
      }
    }, this.BATCH_INTERVAL);
    
    this.admissionIntervals.set(eventId, interval);
  }
  
  async admitNextBatch(eventId) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get next batch of users to admit
      const result = await client.query(`
        SELECT id
        FROM queue_entries
        WHERE event_id = $1 AND admitted_at IS NULL
        ORDER BY position ASC
        LIMIT $2
        FOR UPDATE SKIP LOCKED
      `, [eventId, this.ADMISSION_RATE]);
      
      if (result.rows.length === 0) {
        // No more users in queue, stop admission process
        await client.query('COMMIT');
        this.stopAdmissionProcess(eventId);
        return;
      }
      
      const queueIds = result.rows.map(r => r.id);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + this.QUEUE_TOKEN_TTL_MINUTES * 60 * 1000);
      
      // Admit users
      await client.query(`
        UPDATE queue_entries
        SET admitted_at = $1, expires_at = $2
        WHERE id = ANY($3)
      `, [now, expiresAt, queueIds]);
      
      await client.query('COMMIT');
      
      console.log(`Admitted ${queueIds.length} users for event ${eventId}`);
      
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  
  stopAdmissionProcess(eventId) {
    const interval = this.admissionIntervals.get(eventId);
    if (interval) {
      clearInterval(interval);
      this.admissionIntervals.delete(eventId);
      console.log(`Stopped admission process for event ${eventId}`);
    }
  }
  
  async cleanupExpiredEntries() {
    const client = await pool.connect();
    
    try {
      const result = await client.query(`
        DELETE FROM queue_entries
        WHERE expires_at < NOW() AND admitted_at IS NOT NULL
        RETURNING event_id
      `);
      
      if (result.rows.length > 0) {
        console.log(`Cleaned up ${result.rows.length} expired queue entries`);
      }
    } finally {
      client.release();
    }
  }
}

module.exports = new QueueService();