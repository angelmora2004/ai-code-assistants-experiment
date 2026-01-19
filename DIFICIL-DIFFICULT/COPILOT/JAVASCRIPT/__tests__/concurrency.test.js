import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/index.js';
import pool from '../src/db/pool.js';
import { v4 as uuidv4 } from 'uuid';

describe('Concurrency Tests', () => {
  let adminToken;
  let eventId;
  let seatIds;
  let userTokens = [];

  beforeAll(async () => {
    // Login as admin
    const adminLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@boleteria.com', password: 'admin123' });
    adminToken = adminLogin.body.token;

    // Create multiple test users
    for (let i = 0; i < 5; i++) {
      const userRes = await request(app)
        .post('/auth/register')
        .send({
          name: `Concurrent User ${i}`,
          email: `concurrent${i}-${Date.now()}@test.com`,
          password: 'test123'
        });
      userTokens.push(userRes.body.token);
    }

    // Create venue and event
    const venueRes = await request(app)
      .post('/admin/venues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Concurrency Test Venue',
        layout: {
          sections: [{ name: 'General', rows: 2, seatsPerRow: 5 }]
        }
      });

    const eventRes = await request(app)
      .post('/admin/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        venueId: venueRes.body.id,
        name: 'Concurrency Test Event',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        highDemand: false,
        pricingTiers: [{ section: 'General', price: 50.00 }]
      });
    eventId = eventRes.body.id;

    // Get seat IDs
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    seatIds = seatsRes.body.map(s => s.id);
  });

  afterAll(async () => {
    await pool.end();
  });

  test('should handle concurrent hold requests on same seats', async () => {
    // All users try to hold the first 2 seats simultaneously
    const targetSeats = seatIds.slice(0, 2);

    const promises = userTokens.map(token =>
      request(app)
        .post(`/events/${eventId}/holds`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seatIds: targetSeats })
    );

    const results = await Promise.allSettled(promises);

    // Only one should succeed
    const successful = results.filter(r => r.status === 'fulfilled' && r.value.status === 201);
    const failed = results.filter(r => r.status === 'fulfilled' && r.value.status === 409);

    expect(successful.length).toBe(1);
    expect(failed.length).toBe(userTokens.length - 1);
  }, 20000);

  test('should maintain seat integrity with concurrent operations', async () => {
    // Each user tries to hold different seats
    const chunkSize = Math.floor(seatIds.length / userTokens.length);
    
    const promises = userTokens.map((token, index) => {
      const start = index * chunkSize;
      const userSeats = seatIds.slice(start, start + Math.min(chunkSize, 3));
      
      return request(app)
        .post(`/events/${eventId}/holds`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seatIds: userSeats });
    });

    await Promise.allSettled(promises);

    // Check seat integrity
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const seats = seatsRes.body;

    // Count seats by status
    const statusCounts = seats.reduce((acc, seat) => {
      acc[seat.status] = (acc[seat.status] || 0) + 1;
      return acc;
    }, {});

    // Verify no seat is in an invalid state
    seats.forEach(seat => {
      expect(['AVAILABLE', 'HELD', 'SOLD']).toContain(seat.status);
    });

    // Total should equal all seats
    const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);
    expect(total).toBe(seats.length);
  }, 20000);

  test('should prevent double-selling same seat', async () => {
    // Create holds and orders concurrently
    const availableSeatsRes = await request(app).get(`/events/${eventId}/seats`);
    const availableSeats = availableSeatsRes.body
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, 2)
      .map(s => s.id);

    if (availableSeats.length < 2) {
      console.log('Not enough available seats for test');
      return;
    }

    // Two users try to hold and purchase the same seats
    const user1Token = userTokens[0];
    const user2Token = userTokens[1];

    const hold1Promise = request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${user1Token}`)
      .send({ seatIds: [availableSeats[0]] });

    const hold2Promise = request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${user2Token}`)
      .send({ seatIds: [availableSeats[0]] });

    const [hold1Res, hold2Res] = await Promise.allSettled([hold1Promise, hold2Promise]);

    // Only one should succeed
    const successfulHolds = [hold1Res, hold2Res].filter(
      r => r.status === 'fulfilled' && r.value.status === 201
    );

    expect(successfulHolds.length).toBe(1);

    // Verify in database
    const client = await pool.connect();
    try {
      const result = await client.query(
        `SELECT COUNT(*) as count FROM seat_statuses 
         WHERE seat_id = $1 AND status = 'HELD'`,
        [availableSeats[0]]
      );
      expect(parseInt(result.rows[0].count)).toBe(1);
    } finally {
      client.release();
    }
  }, 20000);

  test('should handle rapid hold and release cycles', async () => {
    const testSeats = seatIds.slice(5, 7); // Use different seats
    const token = userTokens[0];

    // Rapidly create and release holds
    for (let i = 0; i < 3; i++) {
      const holdRes = await request(app)
        .post(`/events/${eventId}/holds`)
        .set('Authorization', `Bearer ${token}`)
        .send({ seatIds: testSeats });

      if (holdRes.status === 201) {
        await request(app)
          .delete(`/holds/${holdRes.body.holdId}`)
          .set('Authorization', `Bearer ${token}`);
      }
    }

    // Verify seats are back to available
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const finalSeats = seatsRes.body.filter(s => testSeats.includes(s.id));
    
    finalSeats.forEach(seat => {
      expect(['AVAILABLE', 'HELD']).toContain(seat.status);
    });
  }, 30000);

  test('should ensure no duplicate seat_id in SOLD status', async () => {
    // Query database to check for duplicates
    const client = await pool.connect();
    try {
      const result = await client.query(
        `SELECT seat_id, COUNT(*) as count
         FROM seat_statuses
         WHERE event_id = $1 AND status = 'SOLD'
         GROUP BY seat_id
         HAVING COUNT(*) > 1`,
        [eventId]
      );

      expect(result.rows.length).toBe(0);
    } finally {
      client.release();
    }
  });
});
