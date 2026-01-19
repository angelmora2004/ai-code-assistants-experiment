const { ValidationError } = require('./errors');

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    throw new ValidationError('Invalid email format');
  }
};

const validatePassword = (password) => {
  if (!password || password.length < 6) {
    throw new ValidationError('Password must be at least 6 characters long');
  }
};

const validateRole = (role) => {
  const validRoles = ['USER', 'ADMIN'];
  if (!validRoles.includes(role)) {
    throw new ValidationError('Invalid role. Must be USER or ADMIN');
  }
};

const validateDateTime = (dateTimeString) => {
  const date = new Date(dateTimeString);
  if (isNaN(date.getTime())) {
    throw new ValidationError('Invalid date-time format. Use ISO-8601');
  }
  return date;
};

const validateDateString = (dateString) => {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    throw new ValidationError('Invalid date format. Use YYYY-MM-DD');
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    throw new ValidationError('Invalid date');
  }
  return dateString;
};

const validatePagination = (page, size) => {
  const pageNum = parseInt(page) || 1;
  const sizeNum = parseInt(size) || 10;
  
  if (pageNum < 1) {
    throw new ValidationError('Page must be greater than 0');
  }
  if (sizeNum < 1 || sizeNum > 100) {
    throw new ValidationError('Size must be between 1 and 100');
  }
  
  return { page: pageNum, size: sizeNum };
};

module.exports = {
  validateEmail,
  validatePassword,
  validateRole,
  validateDateTime,
  validateDateString,
  validatePagination,
};