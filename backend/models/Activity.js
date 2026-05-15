const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  type: {
    type: String,
    required: [true, 'Activity type is required'],
    enum: {
      values: [
        'user_registration',
        'user_deletion',
        'user_activation',
        'user_deactivation',
        'user_update',
        'doctor_registration',
        'patient_registration',
        'appointment_scheduled',
        'appointment_completed',
        'appointment_cancelled',
        'medical_record_created',
        'medical_record_updated',
        'system_event'
      ],
      message: 'Invalid activity type'
    }
  },
  title: {
    type: String,
    required: [true, 'Activity title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Activity description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required']
  },
  targetUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  targetUserRole: {
    type: String,
    enum: ['admin', 'doctor', 'patient'],
    default: null
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
activitySchema.index({ type: 1 });
activitySchema.index({ userId: 1 });
activitySchema.index({ targetUserId: 1 });
activitySchema.index({ createdAt: -1 });
activitySchema.index({ isActive: 1 });

// Virtual for formatted timestamp
activitySchema.virtual('formattedTimestamp').get(function() {
  return this.createdAt.toISOString();
});

// Static method to get recent activities
activitySchema.statics.getRecentActivities = function(limit = 10, filters = {}) {
  const query = { isActive: true };
  
  if (filters.type) {
    query.type = filters.type;
  }
  
  if (filters.userId) {
    query.userId = filters.userId;
  }
  
  if (filters.dateFrom) {
    query.createdAt = { $gte: filters.dateFrom };
  }
  
  if (filters.dateTo) {
    query.createdAt = { ...query.createdAt, $lte: filters.dateTo };
  }
  
  return this.find(query)
    .populate('userId', 'firstName lastName email role')
    .populate('targetUserId', 'firstName lastName email role')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get activities by type
activitySchema.statics.getActivitiesByType = function(type, limit = 20) {
  return this.find({ type, isActive: true })
    .populate('userId', 'firstName lastName email role')
    .populate('targetUserId', 'firstName lastName email role')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Instance method to format activity for frontend
activitySchema.methods.formatForFrontend = function() {
  return {
    id: this._id,
    type: this.type,
    title: this.title,
    description: this.description,
    timestamp: this.createdAt,
    userId: this.userId,
    targetUserId: this.targetUserId,
    targetUserRole: this.targetUserRole,
    metadata: this.metadata,
    userData: this.userId,
    targetUserData: this.targetUserId
  };
};

module.exports = mongoose.model('Activity', activitySchema);
