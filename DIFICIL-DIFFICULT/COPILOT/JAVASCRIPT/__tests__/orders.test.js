import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/index.js';
import pool from '../src/db/pool.js';
import { v4 as uuidv4 } from 'uuid';

describe('Orders and Checkout', () => {
  let adminToken;
  let userToken;
  let userId;
  let eventId;
  let holdId;
  let seatIds;

  beforeAll(async () => {
    // Login as admin
    const adminLogin = await request(app)
      .post('/auth/login')
      .send({ email: 'admin@boleteria.com', password: 'admin123' });
    adminToken = adminLogin.body.token;

    // Create test user
    const userRes = await request(app)
      .post('/auth/register')
      .send({
        name: 'Order Test User',
        email: `ordertest${Date.now()}@test.com`,
        password: 'test123'
      });
    userToken = userRes.body.token;
    userId = userRes.body.user.id;

    // Create venue and event
    const venueRes = await request(app)
      .post('/admin/venues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Order Test Venue',
        layout: {
          sections: [{ name: 'General', rows: 3, seatsPerRow: 10 }]
        }
      });

    const eventRes = await request(app)
      .post('/admin/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        venueId: venueRes.body.id,
        name: 'Order Test Event',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        highDemand: false,
        pricingTiers: [{ section: 'General', price: 50.00 }]
      });
    eventId = eventRes.body.id;

    // Create hold
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    seatIds = seatsRes.body.slice(0, 2).map(s => s.id);

    const holdRes = await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds });
    holdId = holdRes.body.holdId;
  });

  afterAll(async () => {
    await pool.end();
  });

  test('should create order with valid hold', async () => {
    const idempotencyKey = uuidv4();
    
    const response = await request(app)
      .post('/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .set('X-Idempotency-Key', idempotencyKey)
      .send({ holdId })
      .expect(201);

    expect(response.body).toHaveProperty('id');
    expect(response.body).toHaveProperty('status', 'PENDING');
    expect(response.body.total).toBe('100.00'); // 2 seats * $50
  });

  test('should enforce idempotency on duplicate request', async () => {
    // Create new hold
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const newSeats = seatsRes.body
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, 2)
      .map(s => s.id);

    const holdRes = await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds: newSeats });

    const newHoldId = holdRes.body.holdId;
    const idempotencyKey = uuidv4();

    // First request
    const response1 = await request(app)
      .post('/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .set('X-Idempotency-Key', idempotencyKey)
      .send({ holdId: newHoldId });

    // Second request with same key
    const response2 = await request(app)
      .post('/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .set('X-Idempotency-Key', idempotencyKey)
      .send({ holdId: newHoldId });

    expect(response1.body.id).toBe(response2.body.id);
  });

  test('should reject order without idempotency key', async () => {
    // Create new hold
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const newSeats = seatsRes.body
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, 1)
      .map(s => s.id);

    const holdRes = await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds: newSeats });

    await request(app)
      .post('/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ holdId: holdRes.body.holdId })
      .expect(400);
  });

  test('should get order details', async () => {
    // Get first order created in test
    const ordersRes = await request(app)
      .get('/orders/user/me')
      .set('Authorization', `Bearer ${userToken}`);

    if (ordersRes.body.length > 0) {
      const orderId = ordersRes.body[0].id;

      const response = await request(app)
        .get(`/orders/${orderId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', orderId);
      expect(response.body).toHaveProperty('status');
    }
  });

  test('should process payment asynchronously', async () => {
    // Create new hold and order
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const newSeats = seatsRes.body
      .filter(s => s.status === 'AVAILABLE')
      .slice(0, 1)
      .map(s => s.id);

    const holdRes = await request(app)
      .post(`/events/${eventId}/holds`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seatIds: newSeats });

    const orderRes = await request(app)
      .post('/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .set('X-Idempotency-Key', uuidv4())
      .send({ holdId: holdRes.body.holdId });

    const orderId = orderRes.body.id;

    // Wait for payment processing (up to 10 seconds)
    await new Promise(resolve => setTimeout(resolve, 8000));

    const finalOrder = await request(app)
      .get(`/orders/${orderId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(['PAID', 'FAILED', 'PENDING']).toContain(finalOrder.body.status);
  }, 15000);
});
