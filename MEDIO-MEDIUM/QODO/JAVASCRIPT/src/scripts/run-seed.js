import { pool } from '../db.js';
import { seedData } from './seed-data.js';

async function run() {
  await seedData();
  console.log('Seed ejecutado');
  await pool.end();
}

run().catch(err => { console.error(err); process.exit(1); });
