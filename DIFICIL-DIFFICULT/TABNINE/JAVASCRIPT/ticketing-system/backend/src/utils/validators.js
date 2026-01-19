const validator = require('validator');

class Validators {
  static validateEmail(email) {
    if (!email || !validator.isEmail(email)) {
      throw new Error('Invalid email format');
    }
    return true;
  }

  static validatePassword(password) {
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }
    return true;
  }

  static validateUUID(id) {
    if (!id || !validator.isUUID(id)) {
      throw new Error('Invalid ID format');
    }
    return true;
  }

  static validatePositiveNumber(value, fieldName = 'Value') {
    const num = parseFloat(value);
    if (isNaN(num) || num <= 0) {
      throw new Error(`${fieldName} must be a positive number`);
    }
    return true;
  }

  static validateDate(date, fieldName = 'Date') {
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) {
      throw new Error(`${fieldName} must be a valid date`);
    }
    return true;
  }

  static validateFutureDate(date, fieldName = 'Date') {
    this.validateDate(date, fieldName);
    const dateObj = new Date(date);
    if (dateObj <= new Date()) {
      throw new Error(`${fieldName} must be in the future`);
    }
    return true;
  }

  static validateArrayNotEmpty(array, fieldName = 'Array') {
    if (!Array.isArray(array) || array.length === 0) {
      throw new Error(`${fieldName} must be a non-empty array`);
    }
    return true;
  }

  static sanitizeString(str) {
    if (typeof str !== 'string') return '';
    return validator.escape(str.trim());
  }
}

module.exports = Validators;