const User = require('../models/User');

const validateUser = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    // Email validation
    if (!email || !email.includes('@')) {
      return res.status(400).json({ message: 'Valid email is required' });
    }

    // Password validation
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Role validation
    const validRoles = ['patient', 'doctor', 'admin'];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified' });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User with this email already exists' });
    }

    next();
  } catch (error) {
    res.status(500).json({ message: 'Validation error', error: error.message });
  }
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  next();
};

module.exports = {
  validateUser,
  validateLogin,
};
