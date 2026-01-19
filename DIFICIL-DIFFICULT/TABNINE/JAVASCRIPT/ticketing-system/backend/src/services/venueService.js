const pool = require("../config/database");

class VenueService {
  async getVenues() {
    const client = await pool.connect();

    try {
      const result = await client.query(`
        SELECT id, name, layout
        FROM venues
        ORDER BY name ASC
      `);

      return result.rows;
    } finally {
      client.release();
    }
  }

  async getVenueById(venueId) {
    const client = await pool.connect();

    try {
      const result = await client.query(
        `
        SELECT id, name, layout
        FROM venues
        WHERE id = $1
      `,
        [venueId]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } finally {
      client.release();
    }
  }
}

module.exports = new VenueService();
