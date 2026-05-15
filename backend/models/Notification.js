const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['appointment_new', 'appointment_reminder', 'medication_due', 'doctor_update', 'system'], default: 'system', index: true },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false, index: true },
  meta: { type: Object, default: {} },
}, { timestamps: { createdAt: true, updatedAt: false } });

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);




