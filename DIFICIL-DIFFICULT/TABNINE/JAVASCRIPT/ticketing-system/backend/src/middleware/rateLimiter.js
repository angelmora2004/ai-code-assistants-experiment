const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: { error: message },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

// General API rate limiter
const apiLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests per window
  'Too many requests, please try again later'
);

// Auth endpoints rate limiter (stricter)
const authLimiter = createRateLimiter(
  15 * 60 * 1000, // 15 minutes
  5, // 5 requests per window
  'Too many authentication attempts, please try again later'
);

// Hold creation rate limiter
const holdLimiter = createRateLimiter(
  60 * 1000, // 1 minute
  10, // 10 requests per window
  'Too many hold requests, please slow down'
);

module.exports = {
  apiLimiter,
  authLimiter,
  holdLimiter
};