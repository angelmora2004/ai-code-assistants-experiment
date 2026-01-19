import { Router } from 'express';
import { pool, withTransaction } from '../services/db.js';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

// Venues
router.get('/venues', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM venue ORDER BY name');
  res.json(rows);
});
router.post('/venues', async (req, res) => {
  const { name, layout } = req.body || {};
  if (!name || !layout) return res.status(400).json({ error: 'Missing fields' });
  const id = uuidv4();
  await pool.query('INSERT INTO venue (id, name, layout) VALUES ($1,$2,$3)', [id, name, layout]);
  res.status(201).json({ id, name, layout });
});
router.put('/venues/:id', async (req, res) => {
  const { id } = req.params;
  const { name, layout } = req.body || {};
  await pool.query('UPDATE venue SET name=$2, layout=$3 WHERE id=$1', [id, name, layout]);
  res.json({ id, name, layout });
});
router.delete('/venues/:id', async (req, res) => {
  await pool.query('DELETE FROM venue WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

// Events
router.get('/events', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM event ORDER BY start_at');
  res.json(rows.map(r => ({...r, start_at: new Date(r.start_at).toISOString()})));
});
router.post('/events', async (req, res) => {
  const { venueId, name, startAt, status, highDemand, pricing } = req.body || {};
  if (!venueId || !name || !startAt || !status) return res.status(400).json({ error: 'Missing fields' });
  const id = uuidv4();
  await withTransaction(async (client) => {
    await client.query(
      'INSERT INTO event (id, venue_id, name, start_at, status, high_demand) VALUES ($1,$2,$3,$4,$5,$6)',
      [id, venueId, name, new Date(startAt).toISOString(), status, !!highDemand]
    );
    if (Array.isArray(pricing)) {
      for (const p of pricing) {
        await client.query('INSERT INTO price_tier (id, event_id, section, price) VALUES ($1,$2,$3,$4)', [
          uuidv4(), id, p.section, p.price,
        ]);
      }
    }
    // initialize seat_status for event
    await client.query(
      `INSERT INTO seat_status (id, event_id, seat_id, status, version)
       SELECT gen_random_uuid(), $1, s.id, 'AVAILABLE', 0 FROM seat s WHERE s.venue_id=$2
       ON CONFLICT DO NOTHING`,
      [id, venueId]
    );
  });
  res.status(201).json({ id });
});
router.put('/events/:id', async (req, res) => {
  const { id } = req.params;
  const { name, startAt, status, highDemand, pricing } = req.body || {};
  await withTransaction(async (client) => {
    await client.query(
      'UPDATE event SET name=$2, start_at=$3, status=$4, high_demand=$5 WHERE id=$1',
      [id, name, new Date(startAt).toISOString(), status, !!highDemand]
    );
    if (Array.isArray(pricing)) {
      await client.query('DELETE FROM price_tier WHERE event_id=$1', [id]);
      for (const p of pricing) {
        await client.query('INSERT INTO price_tier (id, event_id, section, price) VALUES ($1,$2,$3,$4)', [
          uuidv4(), id, p.section, p.price,
        ]);
      }
    }
  });
  res.json({ id });
});
router.delete('/events/:id', async (req, res) => {
  await pool.query('DELETE FROM event WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

// Optional: mark sold out
router.post('/events/:id/soldout', async (req, res) => {
  const { id } = req.params;
  await withTransaction(async (client) => {
    await client.query(`UPDATE seat_status SET status='SOLD', version=version+1 WHERE event_id=$1 AND status!='SOLD'`, [id]);
  });
  res.json({ ok: true });
});

export default router;
