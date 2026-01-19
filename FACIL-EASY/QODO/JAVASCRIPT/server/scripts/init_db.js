const db = require('../db');

(async () => {
  try {
    await db.query('CREATE TABLE IF NOT EXISTS students (\n      id SERIAL PRIMARY KEY,\n      name VARCHAR(100) NOT NULL,\n      email VARCHAR(150) UNIQUE NOT NULL\n    )');

    await db.query('CREATE TABLE IF NOT EXISTS grades (\n      id SERIAL PRIMARY KEY,\n      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,\n      value NUMERIC NOT NULL\n    )');

    console.log('Database initialized');
    process.exit(0);
  } catch (err) {
    console.error('DB init error:', err);
    process.exit(1);
  }
})();
