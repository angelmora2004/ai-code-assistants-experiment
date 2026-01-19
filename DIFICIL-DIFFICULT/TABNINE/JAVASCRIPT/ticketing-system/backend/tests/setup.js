const pool = require('../config/database');

beforeAll(async () => {
  // Setup test database
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Clean all tables
    await client.query('TRUNCATE users, events, venues, seats, seat_status, holds, orders, queue_entries, payment_attempts CASCADE');
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
});

afterAll(async () => {
  await pool.end();
});

// Helper function to create test user
global.createTestUser = async (role = 'USER') => {
  const bcrypt = require('bcrypt');
  const { v4: uuidv4 } = require('uuid');
  
  const client = await pool.connect();
  try {
    const userId = uuidv4();
    const passwordHash = await bcrypt.hash('testpassword123', 10);
    
    await client.query(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5)',
      [userId, 'Test User', `test${userId}@example.com`, passwordHash, role]
    );
    
    return userId;
  } finally {
    client.release();
  }
};

// Helper function to create test event
global.createTestEvent = async (venueId, highDemand = false) => {
  const { v4: uuidv4 } = require('uuid');
  
  const client = await pool.connect();
  try {
    const eventId = uuidv4();
    const startAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    await client.query(
      'INSERT INTO events (id, venue_id, name, start_at, status, high_demand) VALUES ($1, $2, $3, $4, $5, $6)',
      [eventId, venueId, 'Test Event', startAt, 'EN_VENTA', highDemand]
    );
    
    return eventId;
  } finally {
    client.release();
  }
};

// Helper function to create test venue with seats
global.createTestVenue = async () => {
  const { v4: uuidv4 } = require('uuid');
  
  const client = await pool.connect();
  try {
    const venueId = uuidv4();
    const layout = {
      sections: [
        { name: 'VIP', rows: 2, seatsPerRow: 5, startRow: 'A' },
        { name: 'GENERAL', rows: 3, seatsPerRow: 10, startRow: 'C' }
      ]
    };
    
    await client.query(
      'INSERT INTO venues (id, name, layout) VALUES ($1, $2, $3)',
      [venueId, 'Test Venue', JSON.stringify(layout)]
    );
    
    // Create seats
    const seatIds = [];
    for (const section of layout.sections) {
      for (let i = 0; i < section.rows; i++) {
        const row = String.fromCharCode(section.startRow.charCodeAt(0) + i);
        for (let j = 1; j <= section.seatsPerRow; j++) {
          const seatId = uuidv4();
          await client.query(
            'INSERT INTO seats (id, venue_id, section, row, number) VALUES ($1, $2, $3, $4, $5)',
            [seatId, venueId, section.name, row, j.toString()]
          );
          seatIds.push(seatId);
        }
      }
    }
    
    return { venueId, seatIds };
  } finally {
    client.release();
  }
};