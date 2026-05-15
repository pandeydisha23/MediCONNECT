const express = require('express');
const router = express.Router();
const { 
  signup, 
  login, 
  refreshToken, 
  logout, 
  getProfile, 
  updateProfile,
  changePassword,
  logoutAll
} = require('../controllers/authController');
const { authenticateToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');

// Rate limiters
const loginLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10, keyBuilder: (req) => `login:${req.ip}` });
const signupLimiter = createRateLimiter({ windowMs: 60 * 60_000, max: 20, keyBuilder: (req) => `signup:${req.ip}` });
const refreshLimiter = createRateLimiter({ windowMs: 5 * 60_000, max: 60, keyBuilder: (req) => `refresh:${req.ip}` });
const changePwdLimiter = createRateLimiter({ windowMs: 15 * 60_000, max: 10, keyBuilder: (req) => `changepwd:${req.ip}:${req.user?.id || ''}` });

// Public routes
router.post('/signup', signupLimiter, signup);
router.post('/login', loginLimiter, login);
router.post('/refresh-token', refreshLimiter, refreshToken);

// Protected routes
router.post('/logout', authenticateToken, logout);
router.post('/logout-all', authenticateToken, logoutAll);
router.get('/profile', authenticateToken, getProfile);
router.put('/profile', authenticateToken, updateProfile);
router.put('/change-password', authenticateToken, changePwdLimiter, changePassword);

module.exports = router;
