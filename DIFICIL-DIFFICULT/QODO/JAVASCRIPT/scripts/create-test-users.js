import 'dotenv/config';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const client = await pool.connect();
  try {
    // Delete existing test users
    await client.query("DELETE FROM app_user WHERE email IN ($1, $2, $3)", 
      ['alice@example.com', 'bob@example.com', 'admin@example.com']);
    
    const password = 'password123';
    const hash = await bcrypt.hash(password, 10);
    
    // Insert test users
    await client.query(
      `INSERT INTO app_user (id, name, email, password_hash, role) VALUES 
       (gen_random_uuid(), $1, $2, $3, $4),
       (gen_random_uuid(), $5, $6, $7, $8),
       (gen_random_uuid(), $9, $10, $11, $12)`,
      [
        'Admin', 'admin@example.com', await bcrypt.hash('admin123', 10), 'ADMIN',
        'Alice', 'alice@example.com', hash, 'USER',
        'Bob', 'bob@example.com', hash, 'USER'
      ]
    );
    
    console.log('✓ Test users created successfully\n');
    console.log('Available accounts:');
    console.log('');
    console.log('ADMIN:');
    console.log('  Email:    admin@example.com');
    console.log('  Password: admin123');
    console.log('');
    console.log('USERS:');
    console.log('  Email:    alice@example.com');
    console.log('  Password: password123');
    console.log('');
    console.log('  Email:    bob@example.com');
    console.log('  Password: password123');
  } catch (err) {
    console.error('✕ Error:', err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
