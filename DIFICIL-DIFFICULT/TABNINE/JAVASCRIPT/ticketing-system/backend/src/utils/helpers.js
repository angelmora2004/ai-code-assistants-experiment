const crypto = require('crypto');

class Helpers {
  static generateIdempotencyKey() {
    return crypto.randomBytes(16).toString('hex');
  }

  static calculateExpirationTime(minutes) {
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  static isExpired(expirationDate) {
    return new Date(expirationDate) < new Date();
  }

  static formatPrice(price) {
    return parseFloat(price).toFixed(2);
  }

  static groupBy(array, key) {
    return array.reduce((result, item) => {
      const group = item[key];
      if (!result[group]) {
        result[group] = [];
      }
      result[group].push(item);
      return result;
    }, {});
  }

  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  static chunk(array, size) {
    const chunks = [];
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size));
    }
    return chunks;
  }

  static removeNullValues(obj) {
    return Object.fromEntries(
      Object.entries(obj).filter(([_, v]) => v != null)
    );
  }
}

module.exports = Helpers;