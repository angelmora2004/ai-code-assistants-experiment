#!/usr/bin/env node

/**
 * Database initialization script
 * Runs migrations and seeds the database
 */

const migrate = require('./migrate');
const seed = require('./seeds/seed');
const pool = require('../backend/src/config/database');

async function initializeDatabase() {
  try {
    console.log('🚀 Starting database initialization...\n');
    
    // Run migrations
    await migrate();
    
    // Close the client from migrate
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Run seeds
    console.log('\n📝 Running seeds...');
    await seed();
    
    console.log('\n✅ Database initialization complete!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during initialization:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  initializeDatabase();
}

module.exports = initializeDatabase;
