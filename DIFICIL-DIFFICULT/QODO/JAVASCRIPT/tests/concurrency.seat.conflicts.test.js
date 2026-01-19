import 'dotenv/config';
import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/server.js';
import { resetDb } from './utils.js';

// This test attempts multiple concurrent holds on the same seats and ensures only one succeeds

describe('Concurrency: seat conflict under parallel holds', () => {
  const eventId = '20000000-0000-0000-0000-000000000001';
  jest.setTimeout(20000);
  let cookieA, cookieB, cookieC;

  beforeAll(async () => {
    await resetDb();
    cookieA = (await request(app).post('/auth/login').send({ email:'alice@example.com', password:'alice123' })).headers['set-cookie'].find(c=>c.startsWith('sid='));
    cookieB = (await request(app).post('/auth/login').send({ email:'bob@example.com', password:'alice123' })).headers['set-cookie'].find(c=>c.startsWith('sid='));
    // register extra user
    const r = await request(app).post('/auth/register').send({ name:'Carl', email:'carl@example.com', password:'carl123' });
    expect(r.status).toBe(201);
    cookieC = (await request(app).post('/auth/login').send({ email:'carl@example.com', password:'carl123' })).headers['set-cookie'].find(c=>c.startsWith('sid='));
  });

  test('only one hold obtains the seats', async () => {
    // pick 2 available seats
    const seatsRes = await request(app).get(`/events/${eventId}/seats`);
    expect(seatsRes.status).toBe(200);
    const seatIds = seatsRes.body.filter(s => s.status==='AVAILABLE').slice(0,2).map(s=>s.seat_id);
    expect(seatIds.length).toBe(2);

    const payload = { seatIds };
    // fire concurrent requests
    const promises = [cookieA, cookieB, cookieC].map(cookie =>
      request(app).post(`/events/${eventId}/holds`).set('Cookie', cookie).send(payload)
    );
    const results = await Promise.all(promises);
    const successes = results.filter(r => r.status === 201);
    const conflicts = results.filter(r => r.status === 409);
    expect(successes.length).toBe(1);
    expect(conflicts.length).toBeGreaterThanOrEqual(1);
    // verify seat status HELD for that hold
    const holdId = successes[0].body.holdId;
    expect(holdId).toBeTruthy();
    const seatsRes2 = await request(app).get(`/events/${eventId}/seats`);
    const held = seatsRes2.body.filter(s => seatIds.includes(s.seat_id));
    expect(held.every(s => s.status === 'HELD')).toBe(true);
  });
});
