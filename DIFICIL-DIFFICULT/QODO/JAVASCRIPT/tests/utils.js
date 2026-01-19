import 'dotenv/config';
import { execSync } from 'child_process';
import pg from 'pg';

export async function resetDb() {
  // re-apply migrations and seed for a clean state (simplified for tests)
  execSync('node ./scripts/run-migrations.js', { stdio: 'inherit' });
  execSync('node ./scripts/run-seed.js', { stdio: 'inherit' });
}

export async function getDb() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  return pool;
}
