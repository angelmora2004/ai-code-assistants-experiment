const request = require('supertest');
const app = require('../../server');
const pool = require('../../config/database');

describe('Queue System', () => {
  let venueId, eventId, authToken;

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE users, events, venues, queue_entries CASCADE');
    } finally {
      client.release();
    }

    // Register and login user
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'queue@example.com',
        password: 'password123'
      });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'queue@example.com',
        password: 'password123'
      });

    authToken = loginRes.body.token;

    // Setup venue and high-demand event
    const venue = await createTestVenue();
    venueId = venue.venueId;
    eventId = await createTestEvent(venueId, true);
  });

  it('should allow user to enter queue', async () => {
    const res = await request(app)
      .post('/api/queue/enter')
      .set('Cookie', [`token=${authToken}`])
      .send({ eventId })
      .expect(201);

    expect(res.body.queue).toBeDefined();
    expect(res.body.queue.status).toBe('WAITING');
    expect(res.body.queue.position).toBeDefined();
  });

  it('should retrieve queue status', async () => {
    const enterRes = await request(app)
      .post('/api/queue/enter')
      .set('Cookie', [`token=${authToken}`])
      .send({ eventId })
      .expect(201);

    const queueId = enterRes.body.queue.id;

    const statusRes = await request(app)
      .get(`/api/queue/${queueId}`)
      .set('Cookie', [`token=${authToken}`])
      .expect(200);

    expect(statusRes.body.queue).toBeDefined();
    expect(statusRes.body.queue.id).toBe(queueId);
  });

  it('should prevent duplicate queue entries', async () => {
    await request(app)
      .post('/api/queue/enter')
      .set('Cookie', [`token=${authToken}`])
      .send({ eventId })
      .expect(201);

    await request(app)
      .post('/api/queue/enter')
      .set('Cookie', [`token=${authToken}`])
      .send({ eventId })
      .expect(409);
  });

  it('should not allow queue for non-high-demand events', async () => {
    const normalEventId = await createTestEvent(venueId, false);

    await request(app)
      .post('/api/queue/enter')
      .set('Cookie', [`token=${authToken}`])
      .send({ eventId: normalEventId })
      .expect(400);
  });
});