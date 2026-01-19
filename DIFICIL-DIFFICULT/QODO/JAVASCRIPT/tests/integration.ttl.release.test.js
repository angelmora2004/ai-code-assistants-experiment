import 'dotenv/config';
import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/server.js';
import { resetDb } from './utils.js';

describe('Hold TTL expiration resets HELD seats', () => {
  const eventId = '20000000-0000-0000-0000-000000000001';
  beforeAll(async () => {
    await resetDb();
    process.env.HOLD_TTL_MINUTES = '0';
    process.env.PAYMENT_FORCE_OUTCOME = 'skip';
  });

  test('HELD count returns to 0 after expiration', async () => {
    const loginRes = await request(app).post('/auth/login').send({ email:'alice@example.com', password:'alice123' });
    const cookie = loginRes.headers['set-cookie'].find(c=>c.startsWith('sid='));
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    const seatIds = seatsRes.body.filter(s=>s.status==='AVAILABLE').slice(0,3).map(s=>s.seat_id);
    const holdRes = await request(app).post(`/events/${eventId}/holds`).set('Cookie', cookie).send({ seatIds });
    expect(holdRes.status).toBe(201);
    // count HELD now
    const heldAfterRes = await request(app).get(`/events/${eventId}/seats`);
    const heldCount = heldAfterRes.body.filter(s=>s.status==='HELD').length;
    expect(heldCount).toBeGreaterThanOrEqual(3);
    // Wait for scheduler (5s + buffer)
    await new Promise(r=>setTimeout(r,6500));
    const afterExpireRes = await request(app).get(`/events/${eventId}/seats`);
    const heldAfter = afterExpireRes.body.filter(s=>s.status==='HELD').length;
    expect(heldAfter).toBe(0);
  });
});
