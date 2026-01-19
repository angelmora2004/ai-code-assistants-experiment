const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');

describe('Reservations API', () => {
  let userAgent;
  let user2Agent;
  let adminAgent;
  let roomId;

  beforeAll(async () => {
    // Clean up
    await pool.query('DELETE FROM reservations');
    await pool.query('DELETE FROM rooms');
    await pool.query('DELETE FROM users');

    // Create users
    userAgent = request.agent(app);
    await userAgent.post('/api/auth/register').send({
      name: 'User One',
      email: 'user1@test.com',
      password: 'password123',
      role: 'USER'
    });
    await userAgent.post('/api/auth/login').send({
      email: 'user1@test.com',
      password: 'password123'
    });

    user2Agent = request.agent(app);
    await user2Agent.post('/api/auth/register').send({
      name: 'User Two',
      email: 'user2@test.com',
      password: 'password123',
      role: 'USER'
    });
    await user2Agent.post('/api/auth/login').send({
      email: 'user2@test.com',
      password: 'password123'
    });

    adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/register').send({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'password123',
      role: 'ADMIN'
    });
    await adminAgent.post('/api/auth/login').send({
      email: 'admin@test.com',
      password: 'password123'
    });

    // Create a room
    const roomResponse = await adminAgent.post('/api/rooms').send({
      name: 'Test Conference Room',
      capacity: 10,
      resources: ['Projector']
    });
    roomId = roomResponse.body.room.id;
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('POST /api/reservations', () => {
    it('should create a reservation', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(10, 0, 0, 0);
      
      const endTime = new Date(tomorrow);
      endTime.setUTCHours(11, 0, 0, 0);

      const response = await userAgent
        .post('/api/reservations')
        .send({
          roomId,
          start: tomorrow.toISOString(),
          end: endTime.toISOString()
        });

      expect(response.status).toBe(201);
      expect(response.body.reservation).toHaveProperty('id');
      expect(response.body.reservation.room_id).toBe(roomId);
      expect(response.body.reservation.status).toBe('CONFIRMED');
    });

    it('should reject unauthenticated request', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(14, 0, 0, 0);
      
      const endTime = new Date(tomorrow);
      endTime.setUTCHours(15, 0, 0, 0);

      const response = await request(app)
        .post('/api/reservations')
        .send({
          roomId,
          start: tomorrow.toISOString(),
          end: endTime.toISOString()
        });

      expect(response.status).toBe(401);
    });

    it('should reject reservation with end time before start time', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(15, 0, 0, 0);
      
      const endTime = new Date(tomorrow);
      endTime.setUTCHours(14, 0, 0, 0);

      const response = await userAgent
        .post('/api/reservations')
        .send({
          roomId,
          start: tomorrow.toISOString(),
          end: endTime.toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('after start time');
    });

    it('should reject reservation outside allowed hours', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(7, 0, 0, 0); // Before 8:00
      
      const endTime = new Date(tomorrow);
      endTime.setUTCHours(8, 0, 0, 0);

      const response = await userAgent
        .post('/api/reservations')
        .send({
          roomId,
          start: tomorrow.toISOString(),
          end: endTime.toISOString()
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('at or after');
    });

    it('should reject overlapping reservations', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(10, 30, 0, 0);
      
      const endTime = new Date(tomorrow);
      endTime.setUTCHours(11, 30, 0, 0);

      const response = await user2Agent
        .post('/api/reservations')
        .send({
          roomId,
          start: tomorrow.toISOString(),
          end: endTime.toISOString()
        });

      expect(response.status).toBe(409);
      expect(response.body.error).toContain('already reserved');
    });

    it('should reject reservation for non-existent room', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setUTCHours(16, 0, 0, 0);
      
      const endTime = new Date(tomorrow);
      endTime.setUTCHours(17, 0, 0, 0);

      const response = await userAgent
        .post('/api/reservations')
        .send({
          roomId: 99999,
          start: tomorrow.toISOString(),
          end: endTime.toISOString()
        });

      expect(response.status).toBe(404);
      expect(response.body.error).toContain('Room not found');
    });

    it('should reject more than 2 active reservations per user', async () => {
      const dayAfterTomorrow = new Date();
      dayAfterTomorrow.setDate(dayAfterTomorrow.getDate() + 2);
      
      // Create second reservation
      const start2 = new Date(dayAfterTomorrow);
      start2.setUTCHours(10, 0, 0, 0);
      const end2 = new Date(dayAfterTomorrow);
      end2.setUTCHours(11, 0, 0, 0);

      await userAgent.post('/api/reservations').send({
        roomId,
        start: start2.toISOString(),
        end: end2.toISOString()
      });

      // Try to create third reservation
      const start3 = new Date(dayAfterTomorrow);
      start3.setUTCHours(14, 0, 0, 0);
      const end3 = new Date(dayAfterTomorrow);
      end3.setUTCHours(15, 0, 0, 0);

      const response = await userAgent.post('/api/reservations').send({
        roomId,
        start: start3.toISOString(),
        end: end3.toISOString()
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('cannot have more than 2 active reservations');
    });

    it('should reject more than 3 hours per day', async () => {
      const threeDaysLater = new Date();
      threeDaysLater.setDate(threeDaysLater.getDate() + 3);
      
      // Create 2-hour reservation
      const start1 = new Date(threeDaysLater);
      start1.setUTCHours(9, 0, 0, 0);
      const end1 = new Date(threeDaysLater);
      end1.setUTCHours(11, 0, 0, 0);

      await user2Agent.post('/api/reservations').send({
        roomId,
        start: start1.toISOString(),
        end: end1.toISOString()
      });

      // Try to create 2-hour reservation (total would be 4 hours)
      const start2 = new Date(threeDaysLater);
      start2.setUTCHours(14, 0, 0, 0);
      const end2 = new Date(threeDaysLater);
      end2.setUTCHours(16, 0, 0, 0);

      const response = await user2Agent.post('/api/reservations').send({
        roomId,
        start: start2.toISOString(),
        end: end2.toISOString()
      });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('cannot reserve more than 3 hours per day');
    });
  });

  describe('GET /api/reservations', () => {
    it('should list reservations', async () => {
      const response = await userAgent.get('/api/reservations');

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.pagination).toHaveProperty('total');
    });

    it('should filter reservations by room', async () => {
      const response = await userAgent
        .get('/api/reservations')
        .query({ roomId });

      expect(response.status).toBe(200);
      response.body.data.forEach(reservation => {
        expect(reservation.room_id).toBe(roomId);
      });
    });

    it('should filter reservations by date', async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const dateStr = tomorrow.toISOString().split('T')[0];

      const response = await userAgent
        .get('/api/reservations')
        .query({ date: dateStr });

      expect(response.status).toBe(200);
      response.body.data.forEach(reservation => {
        const resDate = new Date(reservation.start_time).toISOString().split('T')[0];
        expect(resDate).toBe(dateStr);
      });
    });

    it('should paginate results', async () => {
      const response = await userAgent
        .get('/api/reservations')
        .query({ page: 1, size: 2 });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.size).toBe(2);
    });
  });

  describe('GET /api/reservations/my', () => {
    it('should get current user reservations', async () => {
      const response = await userAgent.get('/api/reservations/my');

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should reject unauthenticated request', async () => {
      const response = await request(app).get('/api/reservations/my');

      expect(response.status).toBe(401);
    });

    reservations.test.js (continuation)
Apply
    });

    it('should paginate user reservations', async () => {
      const response = await userAgent
        .get('/api/reservations/my')
        .query({ page: 1, size: 1 });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeLessThanOrEqual(1);
      expect(response.body.pagination).toHaveProperty('total');
    });
  });

  describe('PATCH /api/reservations/:id/cancel', () => {
    let reservationId;

    beforeEach(async () => {
      // Create a new reservation for cancellation tests
      const fourDaysLater = new Date();
      fourDaysLater.setDate(fourDaysLater.getDate() + 4);
      fourDaysLater.setUTCHours(10, 0, 0, 0);
      
      const endTime = new Date(fourDaysLater);
      endTime.setUTCHours(11, 0, 0, 0);

      const response = await userAgent.post('/api/reservations').send({
        roomId,
        start: fourDaysLater.toISOString(),
        end: endTime.toISOString()
      });

      reservationId = response.body.reservation.id;
    });

    it('should cancel own reservation', async () => {
      const response = await userAgent
        .patch(`/api/reservations/${reservationId}/cancel`);

      expect(response.status).toBe(200);
      expect(response.body.reservation.status).toBe('CANCELLED');
      expect(response.body.message).toContain('cancelled');
    });

    it('should not allow cancelling already cancelled reservation', async () => {
      await userAgent.patch(`/api/reservations/${reservationId}/cancel`);

      const response = await userAgent
        .patch(`/api/reservations/${reservationId}/cancel`);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('already cancelled');
    });

    it('should not allow user to cancel another user reservation', async () => {
      const response = await user2Agent
        .patch(`/api/reservations/${reservationId}/cancel`);

      expect(response.status).toBe(403);
      expect(response.body.error).toContain('not authorized');
    });

    it('should allow admin to cancel any reservation', async () => {
      const response = await adminAgent
        .patch(`/api/reservations/${reservationId}/cancel`);

      expect(response.status).toBe(200);
      expect(response.body.reservation.status).toBe('CANCELLED');
    });

    it('should return 404 for non-existent reservation', async () => {
      const response = await userAgent
        .patch('/api/reservations/99999/cancel');

      expect(response.status).toBe(404);
      expect(response.body.error).toContain('not found');
    });

    it('should reject unauthenticated cancellation', async () => {
      const response = await request(app)
        .patch(`/api/reservations/${reservationId}/cancel`);

      expect(response.status).toBe(401);
    });
});