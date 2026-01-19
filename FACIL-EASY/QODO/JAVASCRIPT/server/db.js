const { Pool } = require('pg');
const dotenv = require('dotenv');
dotenv.config();

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT ? Number(process.env.PGPORT) : 5432,
  database: process.env.PGDATABASE || 'students_db_qodo',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'angel',
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
