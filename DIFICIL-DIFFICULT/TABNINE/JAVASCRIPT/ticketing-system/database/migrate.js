const pool = require("../backend/src/config/database");
const fs = require("fs");
const path = require("path");

async function migrate() {
  const client = await pool.connect();

  try {
    console.log("Running migrations...");

    // Run initial schema
    const migrationFile1 = path.join(
      __dirname,
      "migrations",
      "001_initial_schema.sql"
    );
    const sql1 = fs.readFileSync(migrationFile1, "utf8");
    try {
      await client.query(sql1);
      console.log("✅ Initial schema migration completed");
    } catch (error) {
      if (error.code === "42P07") {
        console.log("ℹ️  Initial schema already exists, skipping");
      } else {
        throw error;
      }
    }

    // Run queue and payments schema
    const migrationFile2 = path.join(
      __dirname,
      "migrations",
      "002_queue_and_payments.sql"
    );
    const sql2 = fs.readFileSync(migrationFile2, "utf8");
    try {
      await client.query(sql2);
      console.log("✅ Queue and payments migration completed");
    } catch (error) {
      if (error.code === "42P07") {
        console.log("ℹ️  Queue and payments schema already exists, skipping");
      } else {
        throw error;
      }
    }

    console.log("✅ All migrations completed successfully!");
    console.log("\nTo seed the database, run: npm run seed");

  } catch (error) {
    console.error("❌ Error running migrations:", error.message);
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
