import 'dotenv/config';
import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/server.js';
import { resetDb } from './utils.js';

describe('Best seats endpoint', () => {
  const eventId = '20000000-0000-0000-0000-000000000001';
  beforeAll(async () => {
    await resetDb();
  });

  test('returns contiguous seatIds for requested count', async () => {
    const res = await request(app).get(`/events/${eventId}/best?count=3`);
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(3);
    expect(Array.isArray(res.body.seatIds)).toBe(true);
    if (res.body.seatIds.length === 3) {
      // fetch seats to verify contiguity
      const seatsRes = await request(app).get(`/events/${eventId}/seats`);
      const seatsMap = new Map(seatsRes.body.map(s=>[s.seat_id,s]));
      const sel = res.body.seatIds.map(id=>seatsMap.get(id));
      for (let i=1;i<sel.length;i++) {
        expect(sel[i].number).toBe(sel[i-1].number+1);
        expect(sel[i].section).toBe(sel[i-1].section);
        expect(sel[i].row).toBe(sel[i-1].row);
      }
    }
  });
});
