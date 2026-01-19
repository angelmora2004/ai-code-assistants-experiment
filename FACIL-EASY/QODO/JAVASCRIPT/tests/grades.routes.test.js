const request = require('supertest');
const express = require('express');
const gradesRouter = require('../server/routes/grades');
const db = require('../server/db');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/grades', gradesRouter);
  return app;
}

beforeEach(() => {
  db.query.mockReset();
});

describe('Grades routes', () => {
  test('POST /api/grades adds grade to existing student', async () => {
    // 1) check student exists
    db.query.mockImplementationOnce(async () => ({ rows: [{ '?column?': 1 }], rowCount: 1 }));
    // 2) insert grade
    db.query.mockImplementationOnce(async () => ({ rows: [{ id: 5, student_id: 1, value: 9 }], rowCount: 1 }));

    const app = createApp();
    const res = await request(app)
      .post('/api/grades')
      .send({ student_id: 1, value: 9 })
      .expect(201);

    expect(res.body).toMatchObject({ id: 5, value: 9 });
  });

  test('GET /api/grades/student/:id lists grades', async () => {
    db.query.mockImplementationOnce(async () => ({ rows: [{ id: 1, value: 7 }, { id: 2, value: 8 }], rowCount: 2 }));
    const app = createApp();
    const res = await request(app).get('/api/grades/student/1').expect(200);
    expect(res.body).toHaveLength(2);
  });

  test('PUT /api/grades/:id updates grade', async () => {
    db.query.mockImplementationOnce(async () => ({ rows: [{ id: 2, value: 9 }], rowCount: 1 }));
    const app = createApp();
    const res = await request(app).put('/api/grades/2').send({ value: 9 }).expect(200);
    expect(res.body).toMatchObject({ id: 2, value: 9 });
  });

  test('DELETE /api/grades/:id deletes grade', async () => {
    db.query.mockImplementationOnce(async () => ({ rowCount: 1 }));
    const app = createApp();
    await request(app).delete('/api/grades/2').expect(204);
  });
});
