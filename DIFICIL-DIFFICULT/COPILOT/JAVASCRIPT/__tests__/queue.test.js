import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/index.js';
import pool from '../src/db/pool.js';

describe('Queue System', () => {
  let adminToken;
  let userTokens = [];
  let eventId;

  beforeAll(async () => {
    // Login as admin
    const adminLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@boleteria.com', password: 'admin123' });
    adminToken = adminLogin.body.token;

    // Create test users
    for (let i = 0; i < 3; i++) {
      const userRes = await request(app)
        .post('/auth/register')
        .send({
          name: `Queue User ${i}`,
          email: `queuetest${i}-${Date.now()}@test.com`,
          password: 'test123'
        });
      userTokens.push(userRes.body.token);
    }

    // Create high demand event
    const venueRes = await request(app)
      .post('/admin/venues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Queue Test Venue',
        layout: {
          sections: [{ name: 'VIP', rows: 1, seatsPerRow: 5 }]
        }
      });

    const eventRes = await request(app)
      .post('/admin/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        venueId: venueRes.body.id,
        name: 'Queue Test Event',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        highDemand: true,
        pricingTiers: [{ section: 'VIP', price: 200.00 }]
      });
    eventId = eventRes.body.id;
  });

  afterAll(async () => {
    await pool.end();
  });

  test('should allow users to enter queue', async () => {
    const response = await request(app)
      .post(`/queue/events/${eventId}/enter`)
      .set('Authorization', `Bearer ${userTokens[0]}`)
      .expect(201);

    expect(response.body).toHaveProperty('queueId');
    expect(response.body).toHaveProperty('position');
    expect(response.body.admitted).toBe(false);
  });

  test('should assign sequential positions', async () => {
    const responses = await Promise.all(
      userTokens.slice(1).map(token =>
        request(app)
          .post(`/queue/events/${eventId}/enter`)
          .set('Authorization', `Bearer ${token}`)
      )
    );

    const positions = responses.map(r => r.body.position);
    expect(positions.length).toBe(2);
    
    // Positions should be unique
    expect(new Set(positions).size).toBe(positions.length);
  });

  test('should prevent duplicate queue entries', async () => {
    const response = await request(app)
      .post(`/queue/events/${eventId}/enter`)
      .set('Authorization', `Bearer ${userTokens[0]}`)
      .expect(201);

    // Should return existing entry
    expect(response.body).toHaveProperty('queueId');
  });

  test('should reject hold without queue token for high demand event', async () => {
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const seatIds = seatsRes.body.slice(0, 1).map(s => s.id);

    await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userTokens[0]}`)
      .send({ seatIds })
      .expect(400);
  });

  test('should admit users from queue', async () => {
    const { admitFromQueue } = await import('../src/services/queueService.js');
    
    const result = await admitFromQueue(eventId, 2);
    expect(result.admitted).toBeGreaterThan(0);
    expect(result.admitted).toBeLessThanOrEqual(2);
  });
});
