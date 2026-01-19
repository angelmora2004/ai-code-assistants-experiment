import pkg from 'pg';
import { config } from './config.js';

const { Pool } = pkg;

if (!config.databaseUrl) {
  console.error('DATABASE_URL no configurada');
  process.exit(1);
}

export const pool = new Pool({ connectionString: config.databaseUrl });

export async function query(text, params) {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    return res;
  } finally {
    const duration = Date.now() - start;
    if (process.env.DEBUG_SQL) console.log('executed query', { text, duration });
  }
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
