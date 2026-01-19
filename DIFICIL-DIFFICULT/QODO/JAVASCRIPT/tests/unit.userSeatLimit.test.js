import 'dotenv/config';
import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/server.js';
import { resetDb } from './utils.js';

describe('User seat limit (8 per event)', () => {
  const eventId = '20000000-0000-0000-0000-000000000001';
  beforeAll(async () => {
    await resetDb();
    process.env.PAYMENT_FORCE_OUTCOME = 'success';
  });

  test('cannot exceed 8 seats purchased', async () => {
    const loginRes = await request(app).post('/auth/login').send({ email:'alice@example.com', password:'alice123' });
    const cookie = loginRes.headers['set-cookie'].find(c=>c.startsWith('sid='));
    // Purchase 2 seats four times (total 8) then attempt 2 more should fail at hold creation (422)
    for (let i=0;i<4;i++) {
      const seatsRes = await request(app).get(`/events/${eventId}/seats`);
      const seatIds = seatsRes.body.filter(s=>s.status==='AVAILABLE').slice(0,2).map(s=>s.seat_id);
      const holdRes = await request(app).post(`/events/${eventId}/holds`).set('Cookie', cookie).send({ seatIds });
      expect(holdRes.status).toBe(201);
      const orderRes = await request(app).post('/orders').set('Cookie', cookie).set('X-Idempotency-Key', `k${i}`).send({ holdId: holdRes.body.holdId });
      expect(orderRes.status).toBe(201);
      // poll until PAID
      let status = orderRes.body.status;
      for (let t=0; t<10 && status!=='PAID'; t++) {
        await new Promise(r=>setTimeout(r,300));
        const poll = await request(app).get(`/orders/${orderRes.body.id}`).set('Cookie', cookie);
        status = poll.body.status;
      }
      expect(status).toBe('PAID');
    }
    // Attempt two more seats
    const seatsRes2 = await request(app).get(`/events/${eventId}/seats`);
    const seatIds2 = seatsRes2.body.filter(s=>s.status==='AVAILABLE').slice(0,2).map(s=>s.seat_id);
    const holdFail = await request(app).post(`/events/${eventId}/holds`).set('Cookie', cookie).send({ seatIds: seatIds2 });
    expect([422,409]).toContain(holdFail.status); // 422 expected from limit, could be 409 if seat selection races
  });
});
