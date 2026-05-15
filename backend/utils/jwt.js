const jwt = require('jsonwebtoken');

function getAccessSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET is required in production');
    }
    console.warn('[SECURITY] JWT_SECRET not set; using ephemeral dev secret');
    return 'dev-secret-do-not-use-in-production';
  }
  return secret;
}

function getRefreshSecret() {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_REFRESH_SECRET is required in production');
    }
    console.warn('[SECURITY] JWT_REFRESH_SECRET not set; using ephemeral dev secret');
    return 'dev-refresh-secret-do-not-use-in-production';
  }
  return secret;
}

const generateToken = (payload) => {
  const secret = getAccessSecret();
  return jwt.sign(payload, secret, {
    // Short-lived access token (default 1 hour)
    expiresIn: process.env.JWT_EXPIRE || '1h',
  });
};

const generateRefreshToken = (payload) => {
  const secret = getRefreshSecret();
  return jwt.sign(payload, secret, {
    // Long-lived refresh token (default 30 days)
    expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d',
  });
};

const verifyToken = (token) => {
  const secret = getAccessSecret();
  return jwt.verify(token, secret);
};

const verifyRefreshToken = (token) => {
  const secret = getRefreshSecret();
  return jwt.verify(token, secret);
};

module.exports = {
  generateToken,
  generateRefreshToken,
  verifyToken,
  verifyRefreshToken,
};
