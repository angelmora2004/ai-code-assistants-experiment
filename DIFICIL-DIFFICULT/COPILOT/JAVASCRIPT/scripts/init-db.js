import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

async function initDatabase() {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'boleteria',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'angel',
  });

  try {
    console.log('Initializing database...');

    // Read schema file
    const schemaPath = path.join(__dirname, '..', 'src', 'db', 'schema.sql');
    let schema = fs.readFileSync(schemaPath, 'utf-8');

    // Generate admin password hash
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    
    // Replace placeholder with actual hash
    schema = schema.replace(
      '$2b$10$rKqP0x5QJ5YJ5YJ5YJ5YJuOZx5QJ5YJ5YJ5YJ5YJ5YJ5YJ5YJ5YJe',
      adminPasswordHash
    );

    // Execute schema
    await pool.query(schema);

    console.log('Database initialized successfully!');
    console.log('\nDefault admin credentials:');
    console.log('Email: admin@boleteria.com');
    console.log('Password: admin123');

  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

initDatabase();
