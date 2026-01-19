import scheduler from '../src/services/scheduler.js';
import pool from '../src/db/pool.js';

export default async function globalTeardown() {
  console.log('\n🧹 Ejecutando limpieza global de tests...\n');
  
  // Detener el scheduler
  scheduler.stop();
  
  // Cerrar el pool de conexiones
  await pool.end();
  
  // Esperar un poco para que los intervalos terminen
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  console.log('✅ Limpieza completada\n');
}
