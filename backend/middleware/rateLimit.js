// Lightweight in-memory rate limiter (per IP + route key)
// NOTE: For production at scale, consider Redis-based rate limiting.
const buckets = new Map();

function createRateLimiter({ windowMs = 60_000, max = 10, keyBuilder } = {}) {
  return function rateLimiter(req, res, next) {
    const now = Date.now();
    const key = (keyBuilder ? keyBuilder(req) : `${req.ip}:${req.path}`) || `${req.ip}:${req.path}`;
    let entry = buckets.get(key);
    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ success: false, message: 'Too many requests. Please try again later.' });
    }
    next();
  };
}

module.exports = { createRateLimiter };




