const fs = require("fs");
const path = require("path");
const pool = require("../src/config/database");
const bcrypt = require("bcrypt");

async function runSeeds(silent = false) {
  try {
    if (!silent) console.log("Starting database seeding...");

    // First, hash the password
    const passwordHash = await bcrypt.hash("password123", 10);
    if (!silent) console.log("Generated password hash for seed data");

    const seedsDir = __dirname;
    const files = fs
      .readdirSync(seedsDir)
      .filter((file) => file.endsWith(".sql"))
      .sort();

    for (const file of files) {
      if (!silent) console.log(`Running seed: ${file}`);
      const filePath = path.join(seedsDir, file);
      let sql = fs.readFileSync(filePath, "utf8");

      // Replace the placeholder password hash with the actual hash
      sql = sql.replace(
        /\$2b\$10\$rKvVJkN7mYZ8yGxLxJ5pXeqYqZQJXxJ5pXeqYqZQJXxJ5pXeqYqZQ/g,
        passwordHash
      );

      await pool.query(sql);
      if (!silent) console.log(`✓ Seed ${file} completed successfully`);
    }

    if (!silent) {
      console.log("\nSeed data summary:");
      console.log("- 3 users created (1 ADMIN, 2 USER)");
      console.log("- 4 rooms created");
      console.log("- 6 sample reservations created");
      console.log("\nDefault credentials:");
      console.log("  Admin: admin@example.com / password123");
      console.log("  User1: john@example.com / password123");
      console.log("  User2: jane@example.com / password123");
      console.log("\nAll seeds completed successfully!");
    }

    return true;
  } catch (error) {
    console.error("Seeding failed:", error);
    return false;
  }
}

// When run directly as a script
if (require.main === module) {
  runSeeds().then((success) => {
    process.exit(success ? 0 : 1);
  });
}

module.exports = runSeeds;
