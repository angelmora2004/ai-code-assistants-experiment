import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pg from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const migrationsDir = path.join(__dirname, '../migrations');

function nowIso() {
  return new Date().toISOString();
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

async function getApplied(client) {
  const { rows } = await client.query('SELECT filename FROM schema_migrations');
  return new Set(rows.map((r) => r.filename));
}

async function applyMigration(client, filename, sql) {
  console.log(`[migrate ${nowIso()}] applying ${filename}`);
  await client.query('BEGIN');
  try {
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations(filename) VALUES($1)', [filename]);
    await client.query('COMMIT');
    console.log(`[migrate ${nowIso()}] applied ${filename}`);
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(`[migrate ${nowIso()}] failed ${filename}`, e);
    throw e;
  }
}

async function main() {
  if (!fs.existsSync(migrationsDir)) {
    console.log(`[migrate] no migrations directory at ${migrationsDir}`);
    process.exit(0);
  }

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);

    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    const applied = await getApplied(client);

    for (const f of files) {
      if (applied.has(f)) {
        console.log(`[migrate ${nowIso()}] skip ${f} (already applied)`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, f), 'utf-8');
      await applyMigration(client, f, sql);
    }

    console.log(`[migrate ${nowIso()}] complete`);
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error('[migrate] error', e);
  process.exit(1);
});
