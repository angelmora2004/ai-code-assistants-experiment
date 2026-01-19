import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const client = await pool.connect();
  try {
    // Delete existing admin
    await client.query("DELETE FROM app_user WHERE email = $1", ['admin@example.com']);
    
    // Create admin user with password admin123
    const password = 'admin123';
    const hash = await bcrypt.hash(password, 10);
    
    await client.query(
      `INSERT INTO app_user (id, name, email, password_hash, role) 
       VALUES (gen_random_uuid(), $1, $2, $3, $4)`,
      ['Admin', 'admin@example.com', hash, 'ADMIN']
    );
    
    console.log('✓ Admin user recreated successfully');
    console.log('');
    console.log('Credentials:');
    console.log('  Email:    admin@example.com');
    console.log('  Password: admin123');
  } catch (err) {
    console.error('✕ Error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
