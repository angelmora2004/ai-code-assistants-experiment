import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../services/db.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      'INSERT INTO app_user (id, name, email, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING id, name, email, role',
      [uuidv4(), name, email.toLowerCase(), hash, 'USER']
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Email already exists' });
    console.error('register error', e);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
  const { rows } = await pool.query('SELECT id, name, email, role, password_hash FROM app_user WHERE email=$1', [
    email.toLowerCase(),
  ]);
  const user = rows[0];
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const session = { user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  res.cookie('sid', JSON.stringify(session), { httpOnly: true, signed: true, sameSite: 'lax' });
  res.json(session.user);
});

router.post('/logout', (req, res) => {
  res.clearCookie('sid');
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  try {
    const session = req.signedCookies.sid ? JSON.parse(req.signedCookies.sid) : null;
    res.json(session ? session.user : null);
  } catch {
    res.json(null);
  }
});

export default router;
