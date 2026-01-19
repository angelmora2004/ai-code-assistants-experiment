const request = require('supertest');

// Build an express app instance using the same routers for isolated testing
const express = require('express');
const studentsRouter = require('../server/routes/students');
const db = require('../server/db');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/students', studentsRouter);
  return app;
}

beforeEach(() => {
  db.query.mockReset();
});

describe('Students routes', () => {
  test('POST /api/students creates a student', async () => {
    db.query.mockImplementationOnce(async (text, params) => {
      expect(text).toMatch(/INSERT INTO students/);
      expect(params).toEqual(['Alice', 'alice@example.com']);
      return { rows: [{ id: 1, name: 'Alice', email: 'alice@example.com' }], rowCount: 1 };
    });

    const app = createApp();
    const res = await request(app)
      .post('/api/students')
      .send({ name: 'Alice', email: 'alice@example.com' })
      .expect(201);

    expect(res.body).toMatchObject({ id: 1, name: 'Alice', email: 'alice@example.com' });
  });

  test('GET /api/students lists with averages', async () => {
    db.query.mockImplementationOnce(async () => ({
      rows: [
        { id: 1, name: 'A', email: 'a@ex.com', average: 8.5, grades_count: 2 },
        { id: 2, name: 'B', email: 'b@ex.com', average: 0, grades_count: 0 },
      ],
      rowCount: 2,
    }));

    const app = createApp();
    const res = await request(app).get('/api/students').expect(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toHaveProperty('average', 8.5);
  });

  test('GET /api/students/:id returns details with grades and average', async () => {
    // 1) student
    db.query.mockImplementationOnce(async (text, params) => ({ rows: [{ id: 3, name: 'C', email: 'c@ex.com' }], rowCount: 1 }));
    // 2) grades
    db.query.mockImplementationOnce(async (text, params) => ({ rows: [{ id: 10, student_id: 3, value: 9 }, { id: 11, student_id: 3, value: 7 }], rowCount: 2 }));
    // 3) average
    db.query.mockImplementationOnce(async (text, params) => ({ rows: [{ average: 8 }], rowCount: 1 }));

    const app = createApp();
    const res = await request(app).get('/api/students/3').expect(200);
    expect(res.body).toMatchObject({ id: 3, name: 'C', average: 8 });
    expect(res.body.grades).toHaveLength(2);
  });

  test('PUT /api/students/:id updates student', async () => {
    db.query.mockImplementationOnce(async (text, params) => ({ rows: [{ id: 1, name: 'Alice2', email: 'alice@example.com' }], rowCount: 1 }));
    const app = createApp();
    const res = await request(app)
      .put('/api/students/1')
      .send({ name: 'Alice2' })
      .expect(200);
    expect(res.body).toMatchObject({ name: 'Alice2' });
  });

  test('DELETE /api/students/:id deletes student', async () => {
    db.query.mockImplementationOnce(async () => ({ rowCount: 1 }));
    const app = createApp();
    await request(app).delete('/api/students/1').expect(204);
  });

  test('Filter by min average', async () => {
    db.query.mockImplementationOnce(async (text, params) => {
      expect(text).toMatch(/HAVING COALESCE\(AVG\(g.value\),0\) > \$1/);
      expect(params).toEqual([7]);
      return { rows: [{ id: 1, name: 'A', email: 'a@ex.com', average: 8.5 }], rowCount: 1 };
    });

    const app = createApp();
    const res = await request(app).get('/api/students/filter/min-average/7').expect(200);
    expect(res.body[0]).toHaveProperty('average', 8.5);
  });
});
