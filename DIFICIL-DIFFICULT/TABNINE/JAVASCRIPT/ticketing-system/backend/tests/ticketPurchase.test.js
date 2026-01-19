const request = require('supertest');
const app = require('../../server');
const pool = require('../../config/database');

describe('Ticket Purchase Flow', () => {
  let venueId, eventId, seatIds, authToken;

  beforeAll(async () => {
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE users, events, venues, seats, seat_status, holds, orders CASCADE');
    } finally {
      client.release();
    }

    // Register and login user
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test@example.com',
        password: 'password123'
      });

    authToken = loginRes.body.token;

    // Setup venue and event
    const venue = await createTestVenue();
    venueId = venue.venueId;
    seatIds = venue.seatIds;
    eventId = await createTestEvent(venueId);

    // Initialize seat status and prices
    const client2 = await pool.connect();
    try {
      for (const seatId of seatIds) {
        await client2.query(
          'INSERT INTO seat_status (event_id, seat_id, status) VALUES ($1, $2, $3)',
          [eventId, seatId, 'AVAILABLE']
        );
      }

      await client2.query(
        'INSERT INTO price_tiers (event_id, section, price) VALUES ($1, $2, $3), ($1, $4, $5)',
        [eventId, 'VIP', 100.00, 'GENERAL', 50.00]
      );
    } finally {
      client2.release();
    }
  });

  it('should complete full ticket purchase flow', async () => {
    // 1. Get event details
    const eventRes = await request(app)
      .get(`/api/events/${eventId}`)
      .expect(200);

    expect(eventRes.body.event).toBeDefined();

    // 2. Get available seats
    const seatsRes = await request(app)
      .get(`/api/events/${eventId}/seats`)
      .expect(200);

    expect(seatsRes.body.seats.length).toBeGreaterThan(0);

    // 3. Create hold
    const selectedSeats = seatIds.slice(0, 2);
    const holdRes = await request(app)
      .post('/api/holds')
      .set('Cookie', [`token=${authToken}`])
      .send({
        eventId,
        seatIds: selectedSeats
      })
      .expect(201);

    expect(holdRes.body.hold).toBeDefined();
    const holdId = holdRes.body.hold.id;

    // 4. Create order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Cookie', [`token=${authToken}`])
      .send({ holdId })
      .expect(201);

    expect(orderRes.body.order).toBeDefined();
    expect(orderRes.body.order.status).toBe('PENDING');

    // 5. Verify seats are sold
    const seatsAfterRes = await request(app)
      .get(`/api/events/${eventId}/seats`)
      .expect(200);

    const soldSeats = seatsAfterRes.body.seats.filter(s => 
      selectedSeats.includes(s.id) && s.status === 'SOLD'
    );

    expect(soldSeats.length).toBe(2);
  });

  it('should prevent double booking', async () => {
    const selectedSeats = seatIds.slice(2, 4);

    // First user creates hold
    const holdRes1 = await request(app)
      .post('/api/holds')
      .set('Cookie', [`token=${authToken}`])
      .send({
        eventId,
        seatIds: selectedSeats
      })
      .expect(201);

    // Register second user
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User 2',
        email: 'test2@example.com',
        password: 'password123'
      });

    const loginRes2 = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test2@example.com',
        password: 'password123'
      });

    const authToken2 = loginRes2.body.token;

    // Second user tries to hold same seats
    await request(app)
      .post('/api/holds')
      .set('Cookie', [`token=${authToken2}`])
      .send({
        eventId,
        seatIds: selectedSeats
      })
      .expect(409); // Conflict
  });
});