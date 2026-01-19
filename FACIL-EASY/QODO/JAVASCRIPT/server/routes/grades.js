const express = require('express');
const db = require('../db');
const router = express.Router();

// Add grade to a student
router.post('/', async (req, res) => {
  try {
    const { student_id, value } = req.body;
    if (!student_id || value === undefined) {
      return res.status(400).json({ error: 'student_id and value are required' });
    }
    const val = Number(value);
    if (Number.isNaN(val)) return res.status(400).json({ error: 'value must be a number' });

    const studentExists = await db.query('SELECT 1 FROM students WHERE id = $1', [student_id]);
    if (studentExists.rowCount === 0) return res.status(404).json({ error: 'student not found' });

    const result = await db.query(
      'INSERT INTO grades (student_id, value) VALUES ($1, $2) RETURNING *',
      [student_id, val]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// List grades for a student
router.get('/student/:student_id', async (req, res) => {
  try {
    const { student_id } = req.params;
    const result = await db.query('SELECT * FROM grades WHERE student_id = $1 ORDER BY id ASC', [student_id]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Update a grade
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { value } = req.body;
    const val = value !== undefined ? Number(value) : null;
    const result = await db.query('UPDATE grades SET value = COALESCE($1, value) WHERE id = $2 RETURNING *', [val, id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

// Delete a grade
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM grades WHERE id = $1', [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'not found' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal error' });
  }
});

module.exports = router;
