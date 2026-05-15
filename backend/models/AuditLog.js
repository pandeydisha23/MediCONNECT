const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userRole: { type: String },
  method: { type: String },
  path: { type: String },
  resource: { type: String },
  resourceId: { type: String },
  action: { type: String },
  statusCode: { type: Number },
  success: { type: Boolean },
  ip: { type: String },
  userAgent: { type: String },
  meta: { type: Object, default: {} }
}, {
  timestamps: false
});

auditLogSchema.index({ resource: 1, action: 1, timestamp: -1 });

// Immutability guards: prevent updates/deletes
auditLogSchema.pre('findOneAndUpdate', function(next) {
  next(new Error('AuditLog entries are immutable'));
});
auditLogSchema.pre('updateMany', function(next) {
  next(new Error('AuditLog entries are immutable'));
});
auditLogSchema.pre('deleteOne', function(next) {
  next(new Error('AuditLog entries cannot be deleted'));
});
auditLogSchema.pre('deleteMany', function(next) {
  next(new Error('AuditLog entries cannot be deleted'));
});

module.exports = mongoose.model('AuditLog', auditLogSchema);


