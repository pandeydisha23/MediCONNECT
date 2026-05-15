const Activity = require('../models/Activity');

// Create activity (helper function for other controllers)
const createActivity = async (activityData) => {
  try {
    const activity = new Activity(activityData);
    await activity.save();
    return activity;
  } catch (error) {
    console.error('Error creating activity:', error);
    throw error;
  }
};

// Helper function to log user management activities
const logUserActivity = async (type, userId, targetUserId, targetUserRole, metadata = {}) => {
  try {
    let title, description;
    
    switch (type) {
      case 'user_deletion':
        title = 'User Deleted';
        description = `User ${metadata.targetUserName || 'Unknown'} has been permanently deleted`;
        break;
      case 'user_activation':
        title = 'User Activated';
        description = `User ${metadata.targetUserName || 'Unknown'} has been activated`;
        break;
      case 'user_deactivation':
        title = 'User Deactivated';
        description = `User ${metadata.targetUserName || 'Unknown'} has been deactivated`;
        break;
      case 'user_update':
        title = 'User Updated';
        description = `User ${metadata.targetUserName || 'Unknown'} profile has been updated`;
        break;
      case 'user_registration':
        title = `${targetUserRole === 'doctor' ? 'Doctor' : 'Patient'} Registration`;
        description = `${metadata.targetUserName || 'Unknown'} joined as ${targetUserRole}`;
        break;
      default:
        title = 'User Activity';
        description = 'A user activity occurred';
    }
    
    const activityData = {
      type,
      title,
      description,
      userId,
      targetUserId,
      targetUserRole,
      metadata
    };
    
    const result = await createActivity(activityData);
    return result;
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') {
      console.error('Error logging user activity:', error.message);
    }
    // Don't throw error to prevent breaking the main operation
  }
};

module.exports = {
  createActivity,
  logUserActivity
};
