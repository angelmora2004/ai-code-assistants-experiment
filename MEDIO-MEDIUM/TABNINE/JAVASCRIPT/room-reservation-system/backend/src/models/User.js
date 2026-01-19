const pool = require('../config/database');
const bcrypt = require('bcrypt');
const { ValidationError, NotFoundError } = require('../utils/errors');
const { validateEmail, validatePassword, validateRole } = require('../utils/validators');

class User {
  static async create({ name, email, password, role = 'USER' }) {
    validateEmail(email);
    validatePassword(password);
    validateRole(role);

    if (!name || name.trim().length === 0) {
      throw new ValidationError('Name is required');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, name, email, role, created_at`,
        [name.trim(), email.toLowerCase(), passwordHash, role]
      );
      return result.rows[0];
    } catch (error) {
      if (error.code === '23505') {
        throw new ValidationError('Email already exists');
      }
      throw error;
    }
  }

  static async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    return result.rows[0] || null;
  }

  static async findById(id) {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0] || null;
  }

  static async verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  static async authenticate(email, password) {
    const user = await this.findByEmail(email);
    if (!user) {
      throw new ValidationError('Invalid email or password');
    }

    const isValid = await this.verifyPassword(password, user.password_hash);
    if (!isValid) {
      throw new ValidationError('Invalid email or password');
    }

    const { password_hash, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}

module.exports = User;