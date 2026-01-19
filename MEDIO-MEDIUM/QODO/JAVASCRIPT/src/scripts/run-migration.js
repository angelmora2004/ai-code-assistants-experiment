import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function run() {
  const sql = fs.readFileSync(path.join(__dirname, '../../migrations/001_init.sql'), 'utf8');
  await pool.query(sql);
  console.log('Migraciones ejecutadas');
  await pool.end();
}

run().catch(err => { console.error(err); process.exit(1); });
