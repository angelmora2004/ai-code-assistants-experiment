import { describe, test, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import app from '../src/index.js';
import pool from '../src/db/pool.js';

describe('Authentication API', () => {
  let testUser = {
    name: 'Test User',
    email: `test${Date.now()}@test.com`,
    password: 'test123'
  };

  afterAll(async () => {
    await pool.end();
  });

  test('should register a new user', async () => {
    const response = await request(app)
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    expect(response.body).toHaveProperty('token');
    expect(response.body.user).toHaveProperty('email', testUser.email);
    expect(response.body.user).toHaveProperty('role', 'USER');
  });

  test('should not register duplicate email', async () => {
    await request(app)
      .post('/auth/register')
      .send(testUser)
      .expect(400);
  });

  test('should login with correct credentials', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      })
      .expect(200);

    expect(response.body).toHaveProperty('token');
    testUser.token = response.body.token;
  });

  test('should not login with wrong password', async () => {
    await request(app)
      .post('/auth/login')
      .send({
        email: testUser.email,
        password: 'wrongpassword'
      })
      .expect(401);
  });

  test('should get user profile with valid token', async () => {
    const response = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${testUser.token}`)
      .expect(200);

    expect(response.body).toHaveProperty('email', testUser.email);
  });

  test('should reject invalid token', async () => {
    await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
  });
});
