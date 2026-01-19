import bcrypt from 'bcrypt';
import { pool } from '../db.js';

export async function seedData() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE reservations RESTART IDENTITY CASCADE');
    await client.query('TRUNCATE rooms RESTART IDENTITY CASCADE');
    await client.query('TRUNCATE users RESTART IDENTITY CASCADE');

    const adminHash = await bcrypt.hash('Admin123!', 10);
    const userHash = await bcrypt.hash('User123!', 10);

    const a = await client.query(
      "INSERT INTO users(name, email, password_hash, role) VALUES($1,$2,$3,'ADMIN') RETURNING id",
      ['Admin', 'admin@demo.com', adminHash]
    );
    const u = await client.query(
      "INSERT INTO users(name, email, password_hash, role) VALUES($1,$2,$3,'USER') RETURNING id",
      ['User', 'user@demo.com', userHash]
    );
    const adminId = a.rows[0].id;
    const userId = u.rows[0].id;

    const r1 = await client.query(
      'INSERT INTO rooms(name, capacity, resources) VALUES($1,$2,$3) RETURNING id',
      ['Sala Azul', 10, ['TV','Whiteboard']]
    );
    const r2 = await client.query(
      'INSERT INTO rooms(name, capacity, resources) VALUES($1,$2,$3) RETURNING id',
      ['Sala Verde', 6, ['Projector']]
    );
    const room1 = r1.rows[0].id;

    // Reservations for tomorrow in UTC
    const day = new Date(Date.now() + 24*3600*1000).toISOString().slice(0,10);
    const res1Start = `${day}T09:00:00Z`;
    const res1End = `${day}T10:00:00Z`;
    const res2Start = `${day}T11:00:00Z`;
    const res2End = `${day}T12:30:00Z`;

    await client.query(
      `INSERT INTO reservations(room_id, user_id, start_time, end_time, status, created_at)
       VALUES($1,$2,$3,$4,'CONFIRMED', NOW() AT TIME ZONE 'UTC')`,
      [room1, userId, res1Start, res1End]
    );
    await client.query(
      `INSERT INTO reservations(room_id, user_id, start_time, end_time, status, created_at)
       VALUES($1,$2,$3,$4,'PENDING', NOW() AT TIME ZONE 'UTC')`,
      [room1, userId, res2Start, res2End]
    );

    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
