const pool = require('../backend/src/config/database');
const fs = require('fs');
const path = require('path');

async function migrate() {
  const client = await pool.connect();
  
  try {
    console.log('Running migrations...');
    
    const migrationFile = path.join(__dirname, 'migrations', '001_initial_schema.sql');
    const sql = fs.readFileSync(migrationFile, 'utf8');
    
    await client.query(sql);
    
    console.log('✅ Migrations completed successfully!');
    
  } catch (error) {
    console.error('❌ Error running migrations:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = migrate;