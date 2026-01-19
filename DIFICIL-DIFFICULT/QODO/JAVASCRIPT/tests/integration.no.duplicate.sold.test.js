import 'dotenv/config';
import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/server.js';
import { resetDb } from './utils.js';

describe('No duplicate SOLD seats after payments', () => {
  const eventId = '20000000-0000-0000-0000-000000000001';
  beforeAll(async () => {
    await resetDb();
    process.env.PAYMENT_FORCE_OUTCOME = 'success';
  });

  test('unique SOLD seats after multiple orders', async () => {
    // login two users
    const loginA = await request(app).post('/auth/login').send({ email:'alice@example.com', password:'alice123' });
    const cookieA = loginA.headers['set-cookie'].find(c=>c.startsWith('sid='));
    const loginB = await request(app).post('/auth/login').send({ email:'bob@example.com', password:'alice123' });
    const cookieB = loginB.headers['set-cookie'].find(c=>c.startsWith('sid='));

    // each buys 2 seats
    async function buy(cookie, key){
      const seatsRes = await request(app).get(`/events/${eventId}/seats`);
      const seatIds = seatsRes.body.filter(s=>s.status==='AVAILABLE').slice(0,2).map(s=>s.seat_id);
      const holdRes = await request(app).post(`/events/${eventId}/holds`).set('Cookie', cookie).send({ seatIds });
      expect(holdRes.status).toBe(201);
      const orderRes = await request(app).post('/orders').set('Cookie', cookie).set('X-Idempotency-Key', key).send({ holdId: holdRes.body.holdId });
      expect(orderRes.status).toBe(201);
      let status = orderRes.body.status;
      for (let t=0; t<10 && status!=='PAID'; t++) {
        await new Promise(r=>setTimeout(r,300));
        const poll = await request(app).get(`/orders/${orderRes.body.id}`).set('Cookie', cookie);
        status = poll.body.status;
      }
      expect(status).toBe('PAID');
      return seatIds;
    }
    const aSeats = await buy(cookieA,'ka');
    const bSeats = await buy(cookieB,'kb');

    // verify uniqueness
    const seatsResFinal = await request(app).get(`/events/${eventId}/seats`);
    const soldSeats = seatsResFinal.body.filter(s=>s.status==='SOLD');
    const ids = soldSeats.map(s=>s.seat_id);
    const set = new Set(ids);
    expect(set.size).toBe(ids.length);
    // ensure our purchased seats appear sold
    for (const id of [...aSeats, ...bSeats]) {
      expect(ids).toContain(id);
    }
  });
});
