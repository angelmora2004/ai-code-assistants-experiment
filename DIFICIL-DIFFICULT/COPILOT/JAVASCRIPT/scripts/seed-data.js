import pool from "../src/db/pool.js";
import dotenv from "dotenv";

dotenv.config();

async function seedData() {
  const client = await pool.connect();

  try {
    console.log("Seeding sample data...");

    await client.query("BEGIN");

    // Create a sample venue
    const venueResult = await client.query(`
      INSERT INTO venues (name, layout)
      VALUES 
        ('Teatro Nacional', '{"sections": [
          {"name": "VIP", "rows": 5, "seatsPerRow": 10},
          {"name": "Platea", "rows": 10, "seatsPerRow": 15},
          {"name": "Balcón", "rows": 8, "seatsPerRow": 12}
        ]}'),
        ('Estadio Central', '{"sections": [
          {"name": "Tribuna Norte", "rows": 20, "seatsPerRow": 30},
          {"name": "Tribuna Sur", "rows": 20, "seatsPerRow": 30},
          {"name": "Palco", "rows": 5, "seatsPerRow": 10}
        ]}')
      RETURNING id
    `);

    const venue1Id = venueResult.rows[0].id;
    const venue2Id = venueResult.rows[1].id;

    console.log(`Created venues: ${venue1Id}, ${venue2Id}`);

    // Create seats for venues
    // Venue 1 - Teatro Nacional
    const venue1Sections = [
      { name: "VIP", rows: 5, seatsPerRow: 10 },
      { name: "Platea", rows: 10, seatsPerRow: 15 },
      { name: "Balcón", rows: 8, seatsPerRow: 12 },
    ];

    for (const section of venue1Sections) {
      for (let row = 1; row <= section.rows; row++) {
        for (let seat = 1; seat <= section.seatsPerRow; seat++) {
          await client.query(
            `INSERT INTO seats (venue_id, section, row_number, seat_number)
             VALUES ($1, $2, $3, $4)`,
            [
              venue1Id,
              section.name,
              String.fromCharCode(64 + row),
              seat.toString(),
            ]
          );
        }
      }
    }

    console.log("Created seats for Teatro Nacional");

    // Create events
    const now = new Date();
    const events = [
      {
        venueId: venue1Id,
        name: "Concierto Sinfónico",
        startAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), // +7 days
        highDemand: false,
        pricing: [
          { section: "VIP", price: 150.0 },
          { section: "Platea", price: 80.0 },
          { section: "Balcón", price: 50.0 },
        ],
      },
      {
        venueId: venue1Id,
        name: "Obra de Teatro - Romeo y Julieta",
        startAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000), // +14 days
        highDemand: false,
        pricing: [
          { section: "VIP", price: 120.0 },
          { section: "Platea", price: 70.0 },
          { section: "Balcón", price: 40.0 },
        ],
      },
      {
        venueId: venue1Id,
        name: "Show de Stand-Up Comedy",
        startAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000), // +3 days
        highDemand: true, // High demand event
        pricing: [
          { section: "VIP", price: 200.0 },
          { section: "Platea", price: 100.0 },
          { section: "Balcón", price: 60.0 },
        ],
      },
    ];

    for (const event of events) {
      const eventResult = await client.query(
        `INSERT INTO events (venue_id, name, start_at, status, high_demand)
         VALUES ($1, $2, $3, 'EN_VENTA', $4)
         RETURNING id`,
        [
          event.venueId,
          event.name,
          event.startAt.toISOString(),
          event.highDemand,
        ]
      );

      const eventId = eventResult.rows[0].id;

      // Create price tiers
      for (const tier of event.pricing) {
        await client.query(
          `INSERT INTO price_tiers (event_id, section, price)
           VALUES ($1, $2, $3)`,
          [eventId, tier.section, tier.price]
        );
      }

      // Create seat statuses
      await client.query(
        `INSERT INTO seat_statuses (event_id, seat_id, status)
         SELECT $1, s.id, 'AVAILABLE'
         FROM seats s
         WHERE s.venue_id = $2`,
        [eventId, event.venueId]
      );

      console.log(`Created event: ${event.name} (ID: ${eventId})`);
    }

    // Create sample users
    const bcrypt = (await import("bcrypt")).default;
    const userPassword = await bcrypt.hash("user123", 10);

    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES 
         ('Juan Pérez', 'juan@example.com', $1, 'USER'),
         ('María García', 'maria@example.com', $1, 'USER')`,
      [userPassword]
    );

    console.log("Created sample users (password: user123)");

    await client.query("COMMIT");

    console.log("\n✅ Sample data created successfully!");
    console.log("\nSample Users:");
    console.log("- juan@example.com / user123");
    console.log("- maria@example.com / user123");
    console.log("\nAdmin User:");
    console.log("- admin@boleteria.com / admin123");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error seeding data:", error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedData().catch(console.error);
