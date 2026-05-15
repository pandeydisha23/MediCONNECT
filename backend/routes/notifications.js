const express = require('express');
const router = express.Router();
const { 
  getNotificationsV2, 
  markNotificationAsReadV2, 
  markAllNotificationsAsReadV2,
  createNotification,
  getUnread
} = require('../controllers/notificationsController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Get notifications (persisted)
router.get('/', authenticateToken, getNotificationsV2);
router.get('/unread', authenticateToken, getUnread);

// Mark notification as read (self)
router.put('/:notificationId/read', authenticateToken, markNotificationAsReadV2);

// Mark all notifications as read (self)
router.put('/mark-all-read', authenticateToken, markAllNotificationsAsReadV2);

// Create notification (system/admin/doctor events)
router.post('/', authenticateToken, authorizeRoles('admin', 'doctor'), createNotification);

module.exports = router;
