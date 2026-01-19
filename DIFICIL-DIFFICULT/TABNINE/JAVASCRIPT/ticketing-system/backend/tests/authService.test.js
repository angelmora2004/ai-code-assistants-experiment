const authService = require('../../services/authService');
const pool = require('../../config/database');

describe('AuthService', () => {
  beforeEach(async () => {
    const client = await pool.connect();
    try {
      await client.query('TRUNCATE users CASCADE');
    } finally {
      client.release();
    }
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const user = await authService.register('John Doe', 'john@example.com', 'password123');
      
      expect(user).toBeDefined();
      expect(user.name).toBe('John Doe');
      expect(user.email).toBe('john@example.com');
      expect(user.role).toBe('USER');
      expect(user.password_hash).toBeUndefined();
    });

    it('should throw error for duplicate email', async () => {
      await authService.register('John Doe', 'john@example.com', 'password123');
      
      await expect(
        authService.register('Jane Doe', 'john@example.com', 'password456')
      ).rejects.toThrow('Email already registered');
    });

    it('should hash password correctly', async () => {
      const user = await authService.register('John Doe', 'john@example.com', 'password123');
      
      const client = await pool.connect();
      try {
        const result = await client.query('SELECT password_hash FROM users WHERE id = $1', [user.id]);
        expect(result.rows[0].password_hash).not.toBe('password123');
        expect(result.rows[0].password_hash.length).toBeGreaterThan(20);
      } finally {
        client.release();
      }
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await authService.register('John Doe', 'john@example.com', 'password123');
    });

    it('should login with correct credentials', async () => {
      const result = await authService.login('john@example.com', 'password123');
      
      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.token).toBeDefined();
      expect(result.user.email).toBe('john@example.com');
    });

    it('should throw error for incorrect password', async () => {
      await expect(
        authService.login('john@example.com', 'wrongpassword')
      ).rejects.toThrow('Invalid credentials');
    });

    it('should throw error for non-existent user', async () => {
      await expect(
        authService.login('nonexistent@example.com', 'password123')
      ).rejects.toThrow('Invalid credentials');
    });

    it('should generate valid JWT token', async () => {
      const jwt = require('jsonwebtoken');
      const result = await authService.login('john@example.com', 'password123');
      
      const decoded = jwt.verify(result.token, process.env.JWT_SECRET);
      expect(decoded.userId).toBe(result.user.id);
      expect(decoded.email).toBe(result.user.email);
    });
  });
});