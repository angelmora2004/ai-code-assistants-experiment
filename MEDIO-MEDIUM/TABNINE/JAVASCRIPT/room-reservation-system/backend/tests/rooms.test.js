const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/database');

describe('Rooms API', () => {
  let adminAgent;
  let userAgent;

  beforeAll(async () => {
    // Clean up and create test users
    await pool.query('DELETE FROM reservations');
    await pool.query('DELETE FROM rooms');
    await pool.query('DELETE FROM users');

    // Create admin user
    adminAgent = request.agent(app);
    await adminAgent
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: 'admin@test.com',
        password: 'password123',
        role: 'ADMIN'
      });

    await adminAgent
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'password123'
      });

    // Create regular user
    userAgent = request.agent(app);
    await userAgent
      .post('/api/auth/register')
      .send({
        name: 'Regular User',
        email: 'user@test.com',
        password: 'password123',
        role: 'USER'
      });

    await userAgent
      .post('/api/auth/login')
      .send({
        email: 'user@test.com',
        password: 'password123'
      });
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('POST /api/rooms', () => {
    it('should create a room as admin', async () => {
      const response = await adminAgent
        .post('/api/rooms')
        .send({
          name: 'Conference Room A',
          capacity: 10,
          resources: ['Projector', 'Whiteboard']
        });

      expect(response.status).toBe(201);
      expect(response.body.room).toHaveProperty('id');
      expect(response.body.room.name).toBe('Conference Room A');
      expect(response.body.room.capacity).toBe(10);
      expect(response.body.room.resources).toEqual(['Projector', 'Whiteboard']);
    });

    it('should reject room creation by regular user', async () => {
      const response = await userAgent
        .post('/api/rooms')
        .send({
          name: 'Conference Room B',
          capacity: 8,
          resources: []
        });

      expect(response.status).toBe(403);
    });

    it('should reject room with invalid capacity', async () => {
      const response = await adminAgent
        .post('/api/rooms')
        .send({
          name: 'Invalid Room',
          capacity: 0,
          resources: []
        });

      expect(response.status).toBe(400);
    });

    it('should reject duplicate room name', async () => {
      const response = await adminAgent
        .post('/api/rooms')
        .send({
          name: 'Conference Room A',
          capacity: 5,
          resources: []
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('already exists');
    });
  });

  describe('GET /api/rooms', () => {
    beforeAll(async () => {
      // Create additional rooms for testing
      await adminAgent.post('/api/rooms').send({
        name: 'Meeting Room 1',
        capacity: 4,
        resources: ['Whiteboard']
      });

      await adminAgent.post('/api/rooms').send({
        name: 'Training Room',
        capacity: 20,
        resources: ['Projector', 'Sound System']
      });
    });

    it('should list all rooms', async () => {
      const response = await request(app).get('/api/rooms');

      expect(response.status).toBe(200);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.pagination).toHaveProperty('total');
    });

    it('should filter rooms by name search', async () => {
      const response = await request(app)
        .get('/api/rooms')
        .query({ search: 'Conference' });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeGreaterThan(0);
      expect(response.body.data[0].name).toContain('Conference');
    });

    it('should filter rooms by minimum capacity', async () => {
      const response = await request(app)
        .get('/api/rooms')
        .query({ minCapacity: 10 });

      expect(response.status).toBe(200);
      response.body.data.forEach(room => {
        expect(room.capacity).toBeGreaterThanOrEqual(10);
      });
    });

    it('should filter rooms by resource', async () => {
      const response = await request(app)
        .get('/api/rooms')
        .query({ resource: 'Projector' });

      expect(response.status).toBe(200);
      response.body.data.forEach(room => {
        expect(room.resources).toContain('Projector');
      });
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .get('/api/rooms')
        .query({ page: 1, size: 2 });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.size).toBe(2);
    });
  });

  describe('GET /api/rooms/:id', () => {
    let roomId;

    beforeAll(async () => {
      const response = await adminAgent.post('/api/rooms').send({
        name: 'Test Room Detail',
        capacity: 6,
        resources: ['TV']
      });
      roomId = response.body.room.id;
    });

    it('should get room details', async () => {
      const response = await request(app).get(`/api/rooms/${roomId}`);

      expect(response.status).toBe(200);
      expect(response.body.room.id).toBe(roomId);
      expect(response.body.room.name).toBe('Test Room Detail');
    });

    it('should return 404 for non-existent room', async () => {
      const response = await request(app).get('/api/rooms/99999');

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/rooms/:id', () => {
    let roomId;

    beforeAll(async () => {
      const response = await adminAgent.post('/api/rooms').send({
        name: 'Room To Update',
        capacity: 8,
        resources: []
      });
      roomId = response.body.room.id;
    });

    it('should update room as admin', async () => {
      const response = await adminAgent
        .patch(`/api/rooms/${roomId}`)
        .send({
          name: 'Updated Room Name',
          capacity: 12
        });

      expect(response.status).toBe(200);
      expect(response.body.room.name).toBe('Updated Room Name');
      expect(response.body.room.capacity).toBe(12);
    });

    it('should reject update by regular user', async () => {
      const response = await userAgent
        .patch(`/api/rooms/${roomId}`)
        .send({
          name: 'Unauthorized Update'
        });

      expect(response.status).toBe(403);
    });

    it('should return 404 for non-existent room', async () => {
      const response = await adminAgent
        .patch('/api/rooms/99999')
        .send({
          name: 'Non-existent'
        });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/rooms/:id', () => {
    let roomId;

    beforeAll(async () => {
      const response = await adminAgent.post('/api/rooms').send({
        name: 'Room To Delete',
        capacity: 5,
        resources: []
      });
      roomId = response.body.room.id;
    });

    it('should delete room as admin', async () => {
      const response = await adminAgent.delete(`/api/rooms/${roomId}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toContain('deleted');
    });

    it('should reject delete by regular user', async () => {
      const createResponse = await adminAgent.post('/api/rooms').send({
        name: 'Another Room To Delete',
        capacity: 5,
        resources: []
      });

      const response = await userAgent.delete(`/api/rooms/${createResponse.body.room.id}`);

      expect(response.status).toBe(403);
    });

    it('should return 404 for non-existent room', async () => {
      const response = await adminAgent.delete('/api/rooms/99999');

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/rooms/:id/availability', () => {
    let roomId;
    const today = new Date().toISOString().split('T')[0];

    beforeAll(async () => {
      const response = await adminAgent.post('/api/rooms').send({
        name: 'Availability Test Room',
        capacity: 10,
        resources: []
      });
      roomId = response.body.room.id;
    });

    it('should get room availability for a date', async () => {
      const response = await request(app)
        .get(`/api/rooms/${roomId}/availability`)
        .query({ date: today });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('occupied');
      expect(response.body).toHaveProperty('free');
      expect(Array.isArray(response.body.occupied)).toBe(true);
      expect(Array.isArray(response.body.free)).toBe(true);
    });

    it('should reject invalid date format', async () => {
      const response = await request(app)
        .get(`/api/rooms/${roomId}/availability`)
        .query({ date: 'invalid-date' });

      expect(response.status).toBe(400);
    });

    it('should require date parameter', async () => {
      const response = await request(app)
        .get(`/api/rooms/${roomId}/availability`);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Date parameter is required');
    });

    it('should return 404 for non-existent room', async () => {
      const response = await request(app)
        .get('/api/rooms/99999/availability')
        .query({ date: today });

      expect(response.status).toBe(404);
    });
  });
});