import crypto from 'crypto';
import bcrypt from 'bcrypt';
import { query } from './db.js';

const sessions = new Map(); // sessionId -> { userId, role, createdAt }

export async function hashPassword(password) {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function createSession(user) {
  const id = crypto.randomUUID();
  sessions.set(id, { userId: user.id, role: user.role, createdAt: new Date().toISOString() });
  return id;
}

export function destroySession(id) {
  sessions.delete(id);
}

export async function getUserBySession(sessionId) {
  const s = sessions.get(sessionId);
  if (!s) return null;
  const { rows } = await query('SELECT id, name, email, role FROM users WHERE id=$1', [s.userId]);
  return rows[0] || null;
}
