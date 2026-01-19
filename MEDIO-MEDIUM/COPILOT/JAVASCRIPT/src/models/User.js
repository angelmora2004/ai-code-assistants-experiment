const pool = require("../config/database");
const bcrypt = require("bcrypt");

class User {
  /**
   * Create a new user
   */
  static async create({ name, email, password, role = "USER" }) {
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at",
      [name, email, passwordHash, role]
    );

    return result.rows[0];
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    const result = await pool.query(
      "SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = $1",
      [email]
    );

    return result.rows[0];
  }

  /**
   * Find user by ID
   */
  static async findById(id) {
    const result = await pool.query(
      "SELECT id, name, email, role, created_at FROM users WHERE id = $1",
      [id]
    );

    return result.rows[0];
  }

  /**
   * Verify password
   */
  static async verifyPassword(password, passwordHash) {
    return bcrypt.compare(password, passwordHash);
  }

  /**
   * Check if email exists
   */
  static async emailExists(email) {
    const result = await pool.query("SELECT id FROM users WHERE email = $1", [
      email,
    ]);

    return result.rows.length > 0;
  }
}

module.exports = User;
