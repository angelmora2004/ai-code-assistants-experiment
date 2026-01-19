const User = require('../models/User');
const { ValidationError } = require('../utils/errors');

const register = async (req, res) => {
  const { name, email, password, role } = req.body;
  
  const user = await User.create({ name, email, password, role });
  
  res.status(201).json({
    message: 'User registered successfully',
    user
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    throw new ValidationError('Email and password are required');
  }
  
  const user = await User.authenticate(email, password);
  
  req.session.userId = user.id;
  req.session.userRole = user.role;
  
  res.json({
    message: 'Login successful',
    user
  });
};

const logout = async (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destruction error:', err);
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
};

const getMe = async (req, res) => {
  const user = await User.findById(req.session.userId);
  
  if (!user) {
    throw new ValidationError('User not found');
  }
  
  res.json({ user });
};

module.exports = {
  register,
  login,
  logout,
  getMe,
};