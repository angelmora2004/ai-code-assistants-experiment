import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const seedFile = path.join(__dirname, '../seed/seed.sql');

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    const sql = fs.readFileSync(seedFile, 'utf-8');
    await client.query(sql);
    console.log('[seed] completed');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error('[seed] error', e);
  process.exit(1);
});
