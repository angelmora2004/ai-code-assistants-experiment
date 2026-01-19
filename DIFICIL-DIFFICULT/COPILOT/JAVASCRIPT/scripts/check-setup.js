import pool from '../src/db/pool.js';
import dotenv from 'dotenv';

dotenv.config();

async function checkSetup() {
  console.log('🔍 Verificando configuración del sistema...\n');

  // Check Node.js version
  const nodeVersion = process.version;
  console.log(`✅ Node.js: ${nodeVersion}`);

  // Check environment variables
  console.log('\n📋 Variables de entorno:');
  console.log(`   DB_HOST: ${process.env.DB_HOST || 'NO CONFIGURADO'}`);
  console.log(`   DB_PORT: ${process.env.DB_PORT || 'NO CONFIGURADO'}`);
  console.log(`   DB_NAME: ${process.env.DB_NAME || 'NO CONFIGURADO'}`);
  console.log(`   DB_USER: ${process.env.DB_USER || 'NO CONFIGURADO'}`);
  console.log(`   PORT: ${process.env.PORT || '3000'}`);
  console.log(`   HOLD_TTL_MINUTES: ${process.env.HOLD_TTL_MINUTES || '8'}`);

  // Check database connection
  console.log('\n🔌 Probando conexión a PostgreSQL...');
  try {
    const client = await pool.connect();
    console.log('✅ Conexión a PostgreSQL exitosa');

    // Check if tables exist
    console.log('\n📊 Verificando tablas...');
    const tables = ['users', 'venues', 'seats', 'events', 'price_tiers', 
                   'seat_statuses', 'holds', 'orders', 'payment_attempts', 'queue_entries'];
    
    for (const table of tables) {
      const result = await client.query(
        `SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        )`,
        [table]
      );
      
      if (result.rows[0].exists) {
        const countResult = await client.query(`SELECT COUNT(*) FROM ${table}`);
        console.log(`   ✅ ${table} (${countResult.rows[0].count} registros)`);
      } else {
        console.log(`   ❌ ${table} NO EXISTE`);
      }
    }

    // Check admin user
    console.log('\n👤 Verificando usuario administrador...');
    const adminResult = await client.query(
      `SELECT email, role FROM users WHERE role = 'ADMIN' LIMIT 1`
    );
    
    if (adminResult.rows.length > 0) {
      console.log(`   ✅ Usuario admin encontrado: ${adminResult.rows[0].email}`);
    } else {
      console.log('   ⚠️  No se encontró usuario administrador');
    }

    // Check events
    console.log('\n🎫 Eventos disponibles:');
    const eventsResult = await client.query(
      `SELECT id, name, status FROM events LIMIT 5`
    );
    
    if (eventsResult.rows.length > 0) {
      eventsResult.rows.forEach(event => {
        console.log(`   - ${event.name} (ID: ${event.id}, Estado: ${event.status})`);
      });
    } else {
      console.log('   ℹ️  No hay eventos creados (ejecuta: npm run db:seed)');
    }

    client.release();

  } catch (error) {
    console.log('❌ Error de conexión a PostgreSQL:');
    console.log(`   ${error.message}`);
    console.log('\n💡 Sugerencias:');
    console.log('   1. Verifica que PostgreSQL esté corriendo');
    console.log('   2. Verifica las credenciales en .env');
    console.log('   3. Verifica que la base de datos "boleteria" exista');
    console.log('   4. Ejecuta: npm run db:init');
  } finally {
    await pool.end();
  }

  console.log('\n✨ Verificación completada\n');
}

checkSetup().catch(console.error);
