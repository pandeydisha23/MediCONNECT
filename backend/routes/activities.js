const express = require('express');
const router = express.Router();
const {
  getRecentActivities,
  getAllActivities,
  getActivityStats,
  getActivityFilterOptions
} = require('../controllers/activityController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Get recent activities (admin only)
router.get('/recent', authenticateToken, authorizeRoles('admin'), getRecentActivities);

// Get all activities with pagination (admin only)
router.get('/', authenticateToken, authorizeRoles('admin'), getAllActivities);

// Get activity statistics (admin only)
router.get('/stats', authenticateToken, authorizeRoles('admin'), getActivityStats);

// Get activity filter options (admin only)
router.get('/filter-options', authenticateToken, authorizeRoles('admin'), getActivityFilterOptions);

module.exports = router;
