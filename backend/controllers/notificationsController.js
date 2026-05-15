const Activity = require('../models/Activity');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Get real-time notifications
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    
    // Get recent activities and convert them to notifications
    const recentActivities = await Activity.find({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // Last 24 hours
      isActive: true
    })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate('userId', 'firstName lastName')
    .populate('targetUserId', 'firstName lastName');

    // Get recent appointments for appointment notifications
    const recentAppointments = await Appointment.find({
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('patientId', 'name contactInfo')
    .populate('doctorId', 'name contactInfo')
    .sort({ createdAt: -1 })
    .limit(10);

    // Convert activities to notifications
    const notifications = [];

    // Add activity-based notifications (admin only for user management activities)
    if (userRole === 'admin') {
      recentActivities.forEach(activity => {
        let notification = {
          id: `activity_${activity._id}`,
          type: 'system',
          title: activity.title,
          message: activity.description,
          timestamp: activity.createdAt,
          isRead: false,
          priority: 'medium'
        };

        // Customize based on activity type
        switch (activity.type) {
          case 'user_registration':
            notification.type = 'user';
            notification.priority = 'low';
            notification.title = 'New User Registration';
            notification.message = `${activity.targetUserId?.firstName || 'A user'} has registered`;
            break;
          case 'user_deactivation':
            notification.type = 'user';
            notification.priority = 'medium';
            notification.title = 'User Deactivated';
            notification.message = `${activity.targetUserId?.firstName || 'A user'} has been deactivated`;
            break;
          case 'user_activation':
            notification.type = 'user';
            notification.priority = 'medium';
            notification.title = 'User Activated';
            notification.message = `${activity.targetUserId?.firstName || 'A user'} has been activated`;
            break;
          case 'user_deletion':
            notification.type = 'user';
            notification.priority = 'high';
            notification.title = 'User Deleted';
            notification.message = `${activity.targetUserId?.firstName || 'A user'} has been deleted`;
            break;
          default:
            notification.type = 'system';
            notification.priority = 'medium';
        }

        notifications.push(notification);
      });
    }

    // Add appointment-based notifications based on user role
    recentAppointments.forEach(appointment => {
      let shouldShow = false;
      let title = '';
      let message = '';
      
      if (userRole === 'admin') {
        // Admin sees all appointments
        shouldShow = true;
        title = 'New Appointment Booked';
        message = `Dr. ${appointment.doctorId?.name || 'Unknown Doctor'} has a new appointment with ${appointment.patientId?.name || 'Unknown Patient'}`;
      } else if (userRole === 'doctor' && appointment.doctorId?._id?.toString() === userId) {
        // Doctor sees their own appointments
        shouldShow = true;
        title = 'New Appointment Scheduled';
        message = `You have a new appointment with ${appointment.patientId?.name || 'Unknown Patient'}`;
      } else if (userRole === 'patient' && appointment.patientId?._id?.toString() === userId) {
        // Patient sees their own appointments
        shouldShow = true;
        title = 'Appointment Confirmed';
        message = `Your appointment with Dr. ${appointment.doctorId?.name || 'Unknown Doctor'} has been confirmed`;
      }
      
      if (shouldShow) {
        notifications.push({
          id: `appointment_${appointment._id}`,
          type: 'appointment',
          title,
          message,
          timestamp: appointment.createdAt,
          isRead: false,
          priority: 'medium'
        });
      }
    });

    // Sort by timestamp (most recent first)
    notifications.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Limit to 20 notifications
    const limitedNotifications = notifications.slice(0, 20);

    // Calculate unread count
    const unreadCount = limitedNotifications.filter(n => !n.isRead).length;

    res.json({
      success: true,
      data: {
        notifications: limitedNotifications,
        unreadCount,
        isConnected: true
      }
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch notifications',
      error: error.message
    });
  }
};

// Mark notification as read
const markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    
    // In a real implementation, you'd store read status in database
    // For now, we'll just return success
    res.json({
      success: true,
      message: 'Notification marked as read'
    });

  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark notification as read',
      error: error.message
    });
  }
};

// Mark all notifications as read
const markAllNotificationsAsRead = async (req, res) => {
  try {
    // In a real implementation, you'd update database
    res.json({
      success: true,
      message: 'All notifications marked as read'
    });

  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark all notifications as read',
      error: error.message
    });
  }
};

module.exports = {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
};

// V2: Persisted notifications APIs
async function getNotificationsV2(req, res) {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, unread } = req.query;
    const query = { userId };
    if (typeof unread !== 'undefined') query.isRead = unread === 'true' ? false : true;
    const items = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ userId, isRead: false });
    res.json({ success: true, data: { notifications: items, unreadCount, isConnected: true }, pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / limit), total } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch notifications', error: error.message });
  }
}

async function markNotificationAsReadV2(req, res) {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;
    await Notification.updateOne({ _id: notificationId, userId }, { $set: { isRead: true } });
    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to mark as read', error: error.message });
  }
}

async function markAllNotificationsAsReadV2(req, res) {
  try {
    const userId = req.user.id;
    await Notification.updateMany({ userId, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to mark all as read', error: error.message });
  }
}

async function createNotification(req, res) {
  try {
    const { userId, type = 'system', message, meta } = req.body;
    if (!userId || !message) return res.status(400).json({ success: false, message: 'userId and message are required' });
    const created = await Notification.create({ userId, type, message, meta: meta || {} });
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create notification', error: error.message });
  }
}

async function getUnread(req, res) {
  try {
    const userId = req.user.id;
    const items = await Notification.find({ userId, isRead: false }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: items });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Failed to fetch unread', error: e.message });
  }
}

module.exports.getNotificationsV2 = getNotificationsV2;
module.exports.markNotificationAsReadV2 = markNotificationAsReadV2;
module.exports.markAllNotificationsAsReadV2 = markAllNotificationsAsReadV2;
module.exports.createNotification = createNotification;
module.exports.getUnread = getUnread;
