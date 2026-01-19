const pool = require('./src/config/database');

(async () => {
  try {
    const res = await pool.query('UPDATE events SET high_demand = false RETURNING *;');
    console.log('Updated events:', res.rows.length);
    res.rows.forEach(e => console.log(`  - ${e.name}: high_demand = ${e.high_demand}`));
    process.exit(0);
  } catch(e) {
    console.error('Error:', e.message);
    process.exit(1);
  }
})();
