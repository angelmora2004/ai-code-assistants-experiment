import { Router } from 'express';
import { attachUser, requireRole } from '../middleware/auth.js';
import { query } from '../db.js';
import { validatePagination, validateRoomPayload } from '../validators/schemas.js';
import { dayAvailabilityIntervals } from '../utils/time.js';

export const router = Router();
router.use(attachUser);

// List rooms with pagination and filters
router.get('/', async (req, res) => {
  const { page, size } = validatePagination(req.query);
  const { q, minCapacity, resource } = req.query;
  const where = [];
  const params = [];
  if (q) { params.push('%' + q.toLowerCase() + '%'); where.push(`LOWER(name) LIKE $${params.length}`); }
  if (minCapacity) { params.push(Number(minCapacity)); where.push(`capacity >= $${params.length}`); }
  if (resource) { params.push(resource); where.push(`$${params.length} = ANY(resources)`); }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const offset = (page - 1) * size;
  const list = await query(`SELECT id, name, capacity, resources FROM rooms ${whereSql} ORDER BY id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`, [...params, size, offset]);
  const total = await query(`SELECT COUNT(*)::int AS count FROM rooms ${whereSql}`, params);
  res.json({ page, size, total: total.rows[0].count, items: list.rows });
});

// Create room (ADMIN)
router.post('/', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const { name, capacity, resources } = validateRoomPayload(req.body);
    const { rows } = await query('INSERT INTO rooms(name, capacity, resources) VALUES($1,$2,$3) RETURNING id, name, capacity, resources', [name, capacity, resources]);
    res.status(201).json(rows[0]);
  } catch (e) { next(e); }
});

// Get room detail
router.get('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { rows } = await query('SELECT id, name, capacity, resources FROM rooms WHERE id=$1', [id]);
  if (!rows.length) return res.status(404).json({ error: 'Sala no encontrada' });
  res.json(rows[0]);
});

// Update room (ADMIN)
router.patch('/:id', requireRole('ADMIN'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { name, capacity, resources } = validateRoomPayload(req.body);
    const { rows } = await query('UPDATE rooms SET name=$1, capacity=$2, resources=$3 WHERE id=$4 RETURNING id, name, capacity, resources', [name, capacity, resources, id]);
    if (!rows.length) return res.status(404).json({ error: 'Sala no encontrada' });
    res.json(rows[0]);
  } catch (e) { next(e); }
});

// Delete room (ADMIN)
router.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  const id = Number(req.params.id);
  const del = await query('DELETE FROM rooms WHERE id=$1', [id]);
  if (del.rowCount === 0) return res.status(404).json({ error: 'Sala no encontrada' });
  res.json({ ok: true });
});

// Availability by date
router.get('/:id/availability', async (req, res) => {
  const id = Number(req.params.id);
  const date = (req.query.date || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'date=YYYY-MM-DD requerido' });
  const r = await query('SELECT id FROM rooms WHERE id=$1', [id]);
  if (!r.rows.length) return res.status(404).json({ error: 'Sala no encontrada' });
  const { rows } = await query(
    `SELECT start_time AS start, end_time AS end FROM reservations 
     WHERE room_id=$1 AND status IN ('PENDING','CONFIRMED')
       AND start_time::date=$2::date`,
    [id, date]
  );
  const intervals = dayAvailabilityIntervals(rows, date);
  res.json({ date, intervals });
});
