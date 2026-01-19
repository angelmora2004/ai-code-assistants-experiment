const User = require('../models/User');
const bcrypt = require('bcrypt');
const { ValidationError, AuthenticationError } = require('../utils/errors');

class AuthService {
  async register({ name, email, password, role = 'USER' }) {
    if (!name || !email || !password) {
      throw new ValidationError('Todos los campos son requeridos');
    }

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new ValidationError('El email ya está registrado');
    }

    // Create user (password hashing is done in the model)
    const user = await User.create({ name, email, password, role });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };
  }

  async login({ email, password }) {
    if (!email || !password) {
      throw new ValidationError('Email y contraseña son requeridos');
    }

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      throw new AuthenticationError('Credenciales inválidas');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new AuthenticationError('Credenciales inválidas');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };
  }

  async getUserById(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new ValidationError('Usuario no encontrado');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at
    };
  }
}

module.exports = new AuthService();