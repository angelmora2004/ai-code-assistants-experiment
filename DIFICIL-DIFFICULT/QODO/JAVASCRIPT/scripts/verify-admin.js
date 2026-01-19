import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const client = await pool.connect();
  try {
    // Check if admin exists
    const { rows } = await client.query("SELECT * FROM app_user WHERE email = $1", ['admin@example.com']);
    
    if (rows.length > 0) {
      console.log('[verify-admin] Admin user already exists');
      return;
    }
    
    // Create admin user
    const password = 'admin123';
    const hash = await bcrypt.hash(password, 10);
    
    await client.query(
      `INSERT INTO app_user (id, name, email, password_hash, role) 
       VALUES (gen_random_uuid(), $1, $2, $3, $4)`,
      ['Admin', 'admin@example.com', hash, 'ADMIN']
    );
    
    console.log('[verify-admin] Admin user created successfully');
    console.log('Email: admin@example.com');
    console.log('Password: admin123');
  } catch (err) {
    console.error('[verify-admin] error', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
