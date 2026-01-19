import { Router } from 'express';
import { attachUser, requireAuth } from '../middleware/auth.js';
import { query, withTransaction } from '../db.js';
import { validatePagination, validateReservationPayload } from '../validators/schemas.js';
import { withinBusinessHours, isIsoUtcString, durationHours, isCancellable } from '../utils/time.js';

export const router = Router();
router.use(attachUser);

// Create reservation
router.post('/reservations', requireAuth, async (req, res, next) => {
  try {
    const { roomId, start, end } = validateReservationPayload(req.body);
    if (!isIsoUtcString(start) || !isIsoUtcString(end)) throw Object.assign(new Error('Fechas deben ser ISO-8601 UTC (terminar en Z)'), { status: 400 });
    if (!withinBusinessHours(start, end)) throw Object.assign(new Error('Horario permitido 08:00–20:00 UTC y mismo día'), { status: 400 });
    const userId = req.user.id;
    const hours = durationHours(start, end);
    if (hours <= 0) throw Object.assign(new Error('Rango temporal inválido'), { status: 400 });

    await withTransaction(async (client) => {
      // Check room exists
      const r = await client.query('SELECT 1 FROM rooms WHERE id=$1', [roomId]);
      if (!r.rows.length) throw Object.assign(new Error('Sala no existe'), { status: 404 });

      // Overlap check
      const overlap = await client.query(
        `SELECT 1 FROM reservations 
         WHERE room_id=$1 AND status IN ('PENDING','CONFIRMED')
           AND NOT ($3 >= end_time OR $2 <= start_time)`,
        [roomId, start, end]
      );
      if (overlap.rows.length) throw Object.assign(new Error('Conflicto: reserva solapada'), { status: 409 });

      // Per-user constraints: max 2 active, max 3h per day
      const day = start.slice(0, 10);
      const active = await client.query(
        `SELECT start_time, end_time FROM reservations WHERE user_id=$1 AND status IN ('PENDING','CONFIRMED')`,
        [userId]
      );
      const activeCount = active.rows.length;
      if (activeCount >= 2) throw Object.assign(new Error('Máximo 2 reservas activas por usuario'), { status: 400 });
      const totalDay = active.rows
        .filter(r => r.start_time.toISOString().slice(0,10) === day)
        .reduce((sum, r) => sum + ((r.end_time - r.start_time) / (1000*60*60)), 0);
      if (totalDay + hours > 3) throw Object.assign(new Error('Máximo 3 horas por día por usuario'), { status: 400 });

      const { rows } = await client.query(
        `INSERT INTO reservations(room_id, user_id, start_time, end_time, status, created_at)
         VALUES($1,$2,$3,$4,'PENDING', NOW() AT TIME ZONE 'UTC')
         RETURNING id, room_id AS "roomId", user_id AS "userId", start_time AS start, end_time AS end, status, created_at AS "createdAt"`,
        [roomId, userId, start, end]
      );
      res.status(201).json(rows[0]);
    });
  } catch (e) { next(e); }
});

// List reservations (admin can filter all; user can view their own unless specifying roomId only list that room)
router.get('/reservations', requireAuth, async (req, res) => {
  const { page, size } = validatePagination(req.query);
  const { roomId, date } = req.query;
  const where = [];
  const params = [];
  if (roomId) { params.push(Number(roomId)); where.push(`room_id=$${params.length}`); }
  if (date) { params.push(date); where.push(`start_time::date=$${params.length}`); }
  if (req.user.role !== 'ADMIN') { params.push(req.user.id); where.push(`user_id=$${params.length}`); }
  const whereSql = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const offset = (page - 1) * size;
  const list = await query(
    `SELECT id, room_id AS "roomId", user_id AS "userId", start_time AS start, end_time AS end, status, created_at AS "createdAt" 
     FROM reservations ${whereSql} ORDER BY start_time DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, size, offset]
  );
  const total = await query(`SELECT COUNT(*)::int AS count FROM reservations ${whereSql}`, params);
  res.json({ page, size, total: total.rows[0].count, items: list.rows });
});

// My reservations
router.get('/my/reservations', requireAuth, async (req, res) => {
  const { page, size } = validatePagination(req.query);
  const offset = (page - 1) * size;
  const list = await query(
    `SELECT id, room_id AS "roomId", user_id AS "userId", start_time AS start, end_time AS end, status, created_at AS "createdAt" 
     FROM reservations WHERE user_id=$1 ORDER BY start_time DESC LIMIT $2 OFFSET $3`,
    [req.user.id, size, offset]
  );
  const total = await query('SELECT COUNT(*)::int AS count FROM reservations WHERE user_id=$1', [req.user.id]);
  res.json({ page, size, total: total.rows[0].count, items: list.rows });
});

// Cancel reservation
router.patch('/reservations/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { rows } = await query('SELECT id, user_id AS "userId", start_time AS start, status FROM reservations WHERE id=$1', [id]);
    const r = rows[0];
    if (!r) return res.status(404).json({ error: 'Reserva no encontrada' });
    if (req.user.role !== 'ADMIN' && r.userId !== req.user.id) return res.status(403).json({ error: 'No autorizado' });
    if (!isCancellable(r.start)) throw Object.assign(new Error('Cancelación permitida hasta 30 min antes'), { status: 400 });
    if (r.status === 'CANCELLED') return res.json({ ok: true });
    const up = await query("UPDATE reservations SET status='CANCELLED' WHERE id=$1", [id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

