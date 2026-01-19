const express = require('express');
const db = require('../db');
const router = express.Router();

// Create student
router.post('/', async (req, res) => {
  try {
    const { name, email } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'name and email are required' });
    }
    const result = await db.query(
      'INSERT INTO students (name, email) VALUES ($1, $2) RETURNING *',
      [name, email]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Read all students with avg
router.get('/', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT s.id, s.name, s.email,
              COALESCE(AVG(g.value), 0) AS average,
              COUNT(g.id) as grades_count
       FROM students s
       LEFT JOIN grades g ON g.student_id = s.id
       GROUP BY s.id
       ORDER BY s.id ASC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Read single student with grades and avg
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const studentRes = await db.query('SELECT * FROM students WHERE id = $1', [id]);
    if (studentRes.rowCount === 0) return res.status(404).json({ error: 'not found' });

    const gradesRes = await db.query('SELECT * FROM grades WHERE student_id = $1 ORDER BY id ASC', [id]);
    const avgRes = await db.query('SELECT COALESCE(AVG(value),0) AS average FROM grades WHERE student_id = $1', [id]);

    res.json({ ...studentRes.rows[0], grades: gradesRes.rows, average: Number(avgRes.rows[0].average) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Update student
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email } = req.body;
    const result = await db.query(
      'UPDATE students SET name = COALESCE($1, name), email = COALESCE($2, email) WHERE id = $3 RETURNING *',
      [name ?? null, email ?? null, id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'not found' });
    res.json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'email already exists' });
    }
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Delete student
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM students WHERE id = $1', [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'not found' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Filter by min average using SQL for efficiency
router.get('/filter/min-average/:min', async (req, res) => {
  try {
    const min = Number(req.params.min);
    if (Number.isNaN(min)) return res.status(400).json({ error: 'min must be a number' });
    const result = await db.query(
      `SELECT s.id, s.name, s.email, COALESCE(AVG(g.value),0) AS average
       FROM students s
       LEFT JOIN grades g ON g.student_id = s.id
       GROUP BY s.id
       HAVING COALESCE(AVG(g.value),0) > $1
       ORDER BY s.id ASC`,
      [min]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

module.exports = router;
