
const request = require('supertest');
const express = require('express');
const db = require('./db'); // Importamos el módulo que queremos mockear

// --- Mocking el módulo de la base de datos ---
jest.mock('./db', () => ({
  query: jest.fn(),
}));

// --- Re-importar la lógica de la app después de mockear ---
// Es importante que la app se construya con el mock ya establecido.
// Para ello, movemos la lógica de la app a un archivo separado `app.js`
// y lo importamos aquí.

// Primero, refactoricemos un poco el `index.js` original.
// Separa la configuración de express en un archivo `app.js`

/*
  NOTA DE REFACTORIZACIÓN: 
  Para que las pruebas funcionen correctamente, debemos separar la lógica de Express
  de la parte que inicia el servidor (`app.listen`).

  1. Crea un archivo `app.js` con todo el contenido de `index.js` EXCEPTO `app.listen(...)`.
     Al final de `app.js`, exporta la app: `module.exports = app;`

  2. Modifica tu `index.js` para que solo importe `app.js` y llame a `app.listen`.
     const app = require('./app');
     const port = 3000;
     app.listen(port, () => { ... });

  Asumiremos que esta refactorización se ha hecho para las pruebas.
  Si no quieres refactorizar, las pruebas son más complejas.
  Aquí te muestro el código de prueba asumiendo la refactorización.
*/

// Asumimos que tienes un `app.js` que exporta la app de Express
const app = require('./app'); // Este sería tu nuevo archivo con la lógica de Express

describe('Student API', () => {
  // Limpiar mocks después de cada prueba
  afterEach(() => {
    jest.clearAllMocks();
  });

  // --- Pruebas para GET /students ---
  describe('GET /students', () => {
    it('should return a list of students with their grades and average', async () => {
      const mockStudents = [
        { id: 1, name: 'John Doe', email: 'john@test.com', grades: '[10, 8]', average: 9.00 },
        { id: 2, name: 'Jane Doe', email: 'jane@test.com', grades: '[]', average: 0 },
      ];
      db.query.mockResolvedValue({ rows: mockStudents });

      const response = await request(app).get('/students');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(mockStudents);
      expect(db.query).toHaveBeenCalledTimes(1);
    });

    it('should return 500 if there is a database error', async () => {
      db.query.mockRejectedValue(new Error('DB Error'));

      const response = await request(app).get('/students');

      expect(response.statusCode).toBe(500);
      expect(response.body).toEqual({ error: 'Error fetching students' });
    });
  });

  // --- Pruebas para POST /students ---
  describe('POST /students', () => {
    it('should create a new student and return it', async () => {
      const newStudent = { name: 'Test Student', email: 'test@example.com' };
      const createdStudent = { id: 3, ...newStudent };
      db.query.mockResolvedValue({ rows: [createdStudent] });

      const response = await request(app)
        .post('/students')
        .send(newStudent);

      expect(response.statusCode).toBe(201);
      expect(response.body).toEqual(createdStudent);
      expect(db.query).toHaveBeenCalledWith(
        'INSERT INTO students (name, email) VALUES ($1, $2) RETURNING *',
        [newStudent.name, newStudent.email]
      );
    });

    it('should return 400 if name or email is missing', async () => {
      const response = await request(app)
        .post('/students')
        .send({ name: 'Only Name' });

      expect(response.statusCode).toBe(400);
      expect(response.body).toEqual({ error: 'Name and email are required' });
      expect(db.query).not.toHaveBeenCalled();
    });
  });

  // --- Pruebas para POST /students/:id/grades ---
  describe('POST /students/:id/grades', () => {
    it('should add a grade to a student', async () => {
      const newGrade = { grade: 9.5 };
      const createdGrade = { id: 1, student_id: 1, grade: '9.50' };
      db.query.mockResolvedValue({ rows: [createdGrade] });

      const response = await request(app)
        .post('/students/1/grades')
        .send(newGrade);

      expect(response.statusCode).toBe(201);
      expect(response.body).toEqual(createdGrade);
      expect(db.query).toHaveBeenCalledWith(
        'INSERT INTO grades (student_id, grade) VALUES ($1, $2) RETURNING *',
        [ '1', newGrade.grade ]
      );
    });

    it('should return 400 if grade is missing', async () => {
      const response = await request(app)
        .post('/students/1/grades')
        .send({});

      expect(response.statusCode).toBe(400);
      expect(response.body).toEqual({ error: 'Grade is required' });
    });
  });

  // --- Pruebas para GET /students/filter ---
  describe('GET /students/filter', () => {
    it('should return students with average greater than the given value', async () => {
      const filteredStudents = [
        { id: 1, name: 'High Achiever', email: 'high@test.com', average: 9.5 }
      ];
      db.query.mockResolvedValue({ rows: filteredStudents });

      const response = await request(app).get('/students/filter?average_gt=8');

      expect(response.statusCode).toBe(200);
      expect(response.body).toEqual(filteredStudents);
      expect(db.query).toHaveBeenCalledWith(expect.any(String), ['8']);
    });

    it('should return 400 if average_gt query param is missing', async () => {
      const response = await request(app).get('/students/filter');

      expect(response.statusCode).toBe(400);
      expect(response.body).toEqual({ error: 'average_gt query parameter is required' });
    });
  });
});
