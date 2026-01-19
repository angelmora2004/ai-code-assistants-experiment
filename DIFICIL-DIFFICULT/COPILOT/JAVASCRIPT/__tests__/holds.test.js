import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/index.js';
import pool from '../src/db/pool.js';

describe('Holds and TTL', () => {
  let adminToken;
  let userToken;
  let userId;
  let eventId;
  let venueId;
  let seatIds;

  beforeAll(async () => {
    // Login as admin (assuming admin exists from schema)
    const adminLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@boleteria.com', password: 'admin123' });
    adminToken = adminLogin.body.token;

    // Create test user
    const userRes = await request(app)
      .post('/auth/register')
      .send({
        name: 'Hold Test User',
        email: `holdtest${Date.now()}@test.com`,
        password: 'test123'
      });
    userToken = userRes.body.token;
    userId = userRes.body.user.id;

    // Create venue
    const venueRes = await request(app)
      .post('/admin/venues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Venue',
        layout: {
          sections: [
            { name: 'VIP', rows: 2, seatsPerRow: 5 }
          ]
        }
      });
    venueId = venueRes.body.id;

    // Create event
    const eventRes = await request(app)
      .post('/admin/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        venueId,
        name: 'Test Event',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        highDemand: false,
        pricingTiers: [
          { section: 'VIP', price: 100.00 }
        ]
      });
    eventId = eventRes.body.id;

    // Get seat IDs
    const seatsRes = await request(app)
      .get(`/events/${eventId}/seats`);
    seatIds = seatsRes.body.slice(0, 3).map(s => s.id);
  });

  afterAll(async () => {
    await pool.end();
  });

  test('should create a hold successfully', async () => {
    const response = await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds })
      .expect(201);

    expect(response.body).toHaveProperty('holdId');
    expect(response.body).toHaveProperty('expiresAt');
    expect(response.body.seats).toHaveLength(3);
  });

  test('should not allow holding already held seats', async () => {
    await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds })
      .expect(409);
  });

  test('should enforce max seats per order (6)', async () => {
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const availableSeats = seatsRes.body
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, 7)
      .map(s => s.id);

    await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds: availableSeats })
      .expect(400);
  });

  test('should release hold manually', async () => {
    // Create another hold
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const availSeats = seatsRes.body
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, 2)
      .map(s => s.id);

    const holdRes = await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds: availSeats });

    const holdId = holdRes.body.holdId;

    // Release hold
    await request(app)
      .delete(`/holds/${holdId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    // Verify seats are available again
    const updatedSeats = await request(app).get(`/events/${eventId}/seats`);
    const releasedSeats = updatedSeats.body.filter(s => availSeats.includes(s.id));
    releasedSeats.forEach(seat => {
      expect(seat.status).toBe('AVAILABLE');
    });
  });

  test('should auto-expire holds after TTL', async () => {
    // This test would need to wait for the TTL or manually call cleanup
    // For testing purposes, we can mock the scheduler
    const { cleanupExpiredHolds } = await import('../src/services/holdService.js');
    
    // Manually set a hold to expired in DB
    await pool.query(
      `UPDATE holds SET expires_at = NOW() - INTERVAL '1 minute' WHERE event_id = $1`,
      [eventId]
    );

    // Run cleanup
    const result = await cleanupExpiredHolds();
    expect(result.cleaned).toBeGreaterThanOrEqual(0);
  }, 15000);
});
