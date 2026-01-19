
const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json()); // Para parsear body de requests como JSON

// Servir archivos estáticos del frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// --- API Endpoints ---

// 1. Crear un estudiante
app.post('/students', async (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }
  try {
    const result = await db.query(
      'INSERT INTO students (name, email) VALUES ($1, $2) RETURNING *',
      [name, email]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error creating student' });
  }
});

// 2. Agregar nota a un estudiante
app.post('/students/:id/grades', async (req, res) => {
  const { id } = req.params;
  const { grade } = req.body;
  if (!grade) {
    return res.status(400).json({ error: 'Grade is required' });
  }
  try {
    const result = await db.query(
      'INSERT INTO grades (student_id, grade) VALUES ($1, $2) RETURNING *',
      [id, grade]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error adding grade' });
  }
});

// 3. Obtener todos los estudiantes con sus notas y promedio
app.get('/students', async (req, res) => {
  try {
    const query = `
      SELECT 
        s.id, 
        s.name, 
        s.email, 
        COALESCE(json_agg(g.grade) FILTER (WHERE g.id IS NOT NULL), '[]') as grades,
        COALESCE(AVG(g.grade), 0) as average
      FROM students s
      LEFT JOIN grades g ON s.id = g.student_id
      GROUP BY s.id
      ORDER BY s.name;
    `;
    const { rows } = await db.query(query);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error fetching students' });
  }
});

// 4. Filtrar estudiantes por promedio
app.get('/students/filter', async (req, res) => {
  const { average_gt } = req.query;
  if (!average_gt) {
    return res.status(400).json({ error: 'average_gt query parameter is required' });
  }

  try {
    // Esta consulta devuelve estudiantes cuyo promedio es mayor que el valor proporcionado
    const query = `
      SELECT 
        s.id, 
        s.name, 
        s.email,
        COALESCE(AVG(g.grade), 0) as average
      FROM students s
      LEFT JOIN grades g ON s.id = g.student_id
      GROUP BY s.id
      HAVING COALESCE(AVG(g.grade), 0) > $1
      ORDER BY average DESC;
    `;
    const { rows } = await db.query(query, [average_gt]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error filtering students' });
  }
});

module.exports = app;
