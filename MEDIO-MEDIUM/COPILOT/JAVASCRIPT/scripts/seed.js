const { Pool } = require("pg");
const bcrypt = require("bcrypt");
require("dotenv").config();

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

async function seed() {
  const client = await pool.connect();

  try {
    console.log("Starting seed...");

    // Clear existing data
    console.log("Clearing existing data...");
    await client.query("DELETE FROM reservations");
    await client.query("DELETE FROM rooms");
    await client.query("DELETE FROM users");
    await client.query("ALTER SEQUENCE users_id_seq RESTART WITH 1");
    await client.query("ALTER SEQUENCE rooms_id_seq RESTART WITH 1");
    await client.query("ALTER SEQUENCE reservations_id_seq RESTART WITH 1");

    // Create users
    console.log("Creating users...");
    const adminPassword = await bcrypt.hash("admin123", 10);
    const userPassword = await bcrypt.hash("user123", 10);

    const adminResult = await client.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id",
      ["Admin User", "admin@example.com", adminPassword, "ADMIN"]
    );
    const adminId = adminResult.rows[0].id;

    const userResult = await client.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id",
      ["John Doe", "user@example.com", userPassword, "USER"]
    );
    const userId = userResult.rows[0].id;

    console.log(
      `✓ Created admin (email: admin@example.com, password: admin123)`
    );
    console.log(`✓ Created user (email: user@example.com, password: user123)`);

    // Create rooms
    console.log("Creating rooms...");
    const room1Result = await client.query(
      "INSERT INTO rooms (name, capacity, resources) VALUES ($1, $2, $3) RETURNING id",
      [
        "Sala de Conferencias A",
        20,
        ["Proyector", "Pizarra", "Video Conferencia", "WiFi"],
      ]
    );
    const room1Id = room1Result.rows[0].id;

    const room2Result = await client.query(
      "INSERT INTO rooms (name, capacity, resources) VALUES ($1, $2, $3) RETURNING id",
      [
        "Sala de Reuniones B",
        8,
        ["Pantalla TV", "WiFi", "Teléfono de conferencia"],
      ]
    );
    const room2Id = room2Result.rows[0].id;

    await client.query(
      "INSERT INTO rooms (name, capacity, resources) VALUES ($1, $2, $3)",
      [
        "Sala de Capacitación C",
        30,
        [
          "Proyector",
          "Pizarra",
          "Sistema de audio",
          "WiFi",
          "Aire acondicionado",
        ],
      ]
    );

    console.log("✓ Created 3 rooms");

    // Create sample reservations
    console.log("Creating sample reservations...");

    // Get current date in UTC
    const now = new Date();
    const today = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );

    // Tomorrow's reservations
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    const tomorrowMorning = new Date(tomorrow);
    tomorrowMorning.setUTCHours(10, 0, 0, 0);
    const tomorrowMorningEnd = new Date(tomorrow);
    tomorrowMorningEnd.setUTCHours(11, 30, 0, 0);

    await client.query(
      "INSERT INTO reservations (room_id, user_id, start_time, end_time, status) VALUES ($1, $2, $3, $4, $5)",
      [
        room1Id,
        userId,
        tomorrowMorning.toISOString(),
        tomorrowMorningEnd.toISOString(),
        "CONFIRMED",
      ]
    );

    const tomorrowAfternoon = new Date(tomorrow);
    tomorrowAfternoon.setUTCHours(14, 0, 0, 0);
    const tomorrowAfternoonEnd = new Date(tomorrow);
    tomorrowAfternoonEnd.setUTCHours(16, 0, 0, 0);

    await client.query(
      "INSERT INTO reservations (room_id, user_id, start_time, end_time, status) VALUES ($1, $2, $3, $4, $5)",
      [
        room2Id,
        userId,
        tomorrowAfternoon.toISOString(),
        tomorrowAfternoonEnd.toISOString(),
        "CONFIRMED",
      ]
    );

    // Next week reservation
    const nextWeek = new Date(today);
    nextWeek.setUTCDate(nextWeek.getUTCDate() + 7);
    nextWeek.setUTCHours(9, 0, 0, 0);
    const nextWeekEnd = new Date(nextWeek);
    nextWeekEnd.setUTCHours(10, 0, 0, 0);

    await client.query(
      "INSERT INTO reservations (room_id, user_id, start_time, end_time, status) VALUES ($1, $2, $3, $4, $5)",
      [
        room1Id,
        adminId,
        nextWeek.toISOString(),
        nextWeekEnd.toISOString(),
        "PENDING",
      ]
    );

    console.log("✓ Created 3 sample reservations");
    console.log("\nSeed completed successfully!");
    console.log("\nTest credentials:");
    console.log("Admin - email: admin@example.com, password: admin123");
    console.log("User  - email: user@example.com, password: user123");
  } catch (error) {
    console.error("Seed failed:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
