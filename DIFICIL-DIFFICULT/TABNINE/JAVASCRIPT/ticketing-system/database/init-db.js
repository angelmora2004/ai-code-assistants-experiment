#!/usr/bin/env node

/**
 * Database seeding script
 * Seeds the database with initial data
 */

const pool = require("../backend/src/config/database");
const path = require("path");

async function seedDatabase() {
  const client = await pool.connect();

  try {
    // Check if data already exists
    const userCount = await client.query("SELECT COUNT(*) FROM users");
    if (parseInt(userCount.rows[0].count) > 0) {
      console.log("ℹ️  Database already seeded, skipping...");
      return;
    }

    // Import bcrypt from backend node_modules
    const bcrypt = require(path.join(
      __dirname,
      "../backend/node_modules/bcrypt"
    ));

    await client.query("BEGIN");

    console.log("Seeding database...");

    // Create users
    const passwordHash = await bcrypt.hash("password123", 10);

    const userResult = await client.query(
      `
      INSERT INTO users (name, email, password_hash, role)
      VALUES 
        ('Admin User', 'admin@example.com', $1, 'ADMIN'),
        ('John Doe', 'john@example.com', $1, 'USER'),
        ('Jane Smith', 'jane@example.com', $1, 'USER')
      RETURNING id
    `,
      [passwordHash]
    );

    console.log("✓ Users created");

    // Create venue
    const venueLayout = {
      sections: [
        {
          name: "VIP",
          rows: 5,
          seatsPerRow: 10,
          startRow: "A",
        },
        {
          name: "GENERAL",
          rows: 15,
          seatsPerRow: 20,
          startRow: "F",
        },
        {
          name: "BALCONY",
          rows: 10,
          seatsPerRow: 15,
          startRow: "U",
        },
      ],
    };

    const venueResult = await client.query(
      `
      INSERT INTO venues (name, layout)
      VALUES ('Gran Teatro Nacional', $1)
      RETURNING id
    `,
      [JSON.stringify(venueLayout)]
    );

    const venueId = venueResult.rows[0].id;
    console.log("✓ Venue created");

    // Create seats
    const seats = [];
    for (const section of venueLayout.sections) {
      for (let i = 0; i < section.rows; i++) {
        const rowLetter = String.fromCharCode(
          section.startRow.charCodeAt(0) + i
        );
        for (let j = 1; j <= section.seatsPerRow; j++) {
          seats.push({
            venueId,
            section: section.name,
            row: rowLetter,
            number: j.toString(),
          });
        }
      }
    }

    for (const seat of seats) {
      await client.query(
        `
        INSERT INTO seats (venue_id, section, row, number)
        VALUES ($1, $2, $3, $4)
      `,
        [seat.venueId, seat.section, seat.row, seat.number]
      );
    }

    console.log(`✓ ${seats.length} seats created`);

    // Create events
    const now = new Date();
    const event1Date = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const event2Date = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    const eventResult = await client.query(
      `
      INSERT INTO events (venue_id, name, start_at, status, high_demand)
      VALUES 
        ($1, 'Concierto Rock Internacional', $2, 'EN_VENTA', true),
        ($1, 'Festival de Jazz', $3, 'EN_VENTA', false)
      RETURNING id
    `,
      [venueId, event1Date.toISOString(), event2Date.toISOString()]
    );

    const event1Id = eventResult.rows[0].id;
    const event2Id = eventResult.rows[1].id;
    console.log("✓ Events created");

    // Create price tiers
    await client.query(
      `
      INSERT INTO price_tiers (event_id, section, price)
      VALUES 
        ($1, 'VIP', 150.00),
        ($1, 'GENERAL', 75.00),
        ($1, 'BALCONY', 50.00),
        ($2, 'VIP', 120.00),
        ($2, 'GENERAL', 60.00),
        ($2, 'BALCONY', 40.00)
    `,
      [event1Id, event2Id]
    );

    console.log("✓ Price tiers created");

    // Create seat status for all seats in both events
    const seatIds = await client.query(
      "SELECT id FROM seats WHERE venue_id = $1",
      [venueId]
    );

    for (const seatRow of seatIds.rows) {
      await client.query(
        `
        INSERT INTO seat_status (event_id, seat_id, status)
        VALUES ($1, $2, 'AVAILABLE'), ($3, $2, 'AVAILABLE')
      `,
        [event1Id, seatRow.id, event2Id]
      );
    }

    console.log("✓ Seat status initialized");

    await client.query("COMMIT");
    console.log("\n✅ Database seeded successfully!");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Error seeding database:", error.message);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = seedDatabase;
