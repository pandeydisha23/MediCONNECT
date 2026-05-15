const mongoose = require('mongoose');
const Patient = require('./Patient');
const Doctor = require('./Doctor');

const appointmentSchema = new mongoose.Schema({
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: [true, 'Patient ID is required'],
    validate: {
      validator: async function(patientId) {
        const Patient = mongoose.model('Patient');
        const patient = await Patient.findById(patientId);
        return patient !== null;
      },
      message: 'Patient does not exist'
    }
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Doctor ID is required'],
    validate: {
      validator: async function(doctorId) {
        const Doctor = mongoose.model('Doctor');
        const doctor = await Doctor.findById(doctorId);
        return doctor !== null;
      },
      message: 'Doctor does not exist'
    }
  },
  appointmentDate: {
    type: Date,
    required: [true, 'Appointment date is required'],
    validate: {
      validator: function(date) {
        return date > new Date();
      },
      message: 'Appointment date must be in the future'
    }
  },
  appointmentTime: {
    type: String,
    required: [true, 'Appointment time is required'],
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
  },
  duration: {
    type: Number,
    default: 30, // minutes
    min: [15, 'Minimum appointment duration is 15 minutes'],
    max: [120, 'Maximum appointment duration is 120 minutes']
  },
  status: {
    type: String,
    enum: {
      values: ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
      message: 'Status must be one of: scheduled, confirmed, in-progress, completed, cancelled, no-show'
    },
    default: 'scheduled'
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  reason: {
    type: String,
    required: [true, 'Appointment reason is required'],
    trim: true,
    maxlength: [500, 'Reason cannot exceed 500 characters']
  },
  diagnosis: {
    type: String,
    trim: true,
    maxlength: [500, 'Diagnosis cannot exceed 500 characters']
  },
  prescription: {
    medications: [{
      name: {
        type: String,
        trim: true,
        maxlength: [100, 'Medication name cannot exceed 100 characters']
      },
      dosage: {
        type: String,
        trim: true,
        maxlength: [50, 'Dosage cannot exceed 50 characters']
      },
      frequency: {
        type: String,
        trim: true,
        maxlength: [50, 'Frequency cannot exceed 50 characters']
      },
      duration: {
        type: String,
        trim: true,
        maxlength: [50, 'Duration cannot exceed 50 characters']
      },
      instructions: {
        type: String,
        trim: true,
        maxlength: [200, 'Instructions cannot exceed 200 characters']
      }
    }],
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Prescription notes cannot exceed 500 characters']
    }
  },
  followUpRequired: {
    type: Boolean,
    default: false
  },
  followUpDate: {
    type: Date,
    validate: {
      validator: function(date) {
        if (!date) return true; // Optional field
        return date > this.appointmentDate;
      },
      message: 'Follow-up date must be after appointment date'
    }
  },
  cancellationReason: {
    type: String,
    trim: true,
    maxlength: [300, 'Cancellation reason cannot exceed 300 characters']
  },
  cancelledBy: {
    type: String,
    enum: ['patient', 'doctor', 'admin', 'system']
  },
  cancelledAt: {
    type: Date
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded', 'failed'],
    default: 'pending'
  },
  paymentAmount: {
    type: Number,
    min: [0, 'Payment amount cannot be negative']
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  reminderDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  archivedAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for appointment datetime
appointmentSchema.virtual('appointmentDateTime').get(function() {
  const date = new Date(this.appointmentDate);
  const [hours, minutes] = this.appointmentTime.split(':');
  date.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  return date;
});

// Virtual for appointment status display
appointmentSchema.virtual('statusDisplay').get(function() {
  const statusMap = {
    'scheduled': 'Scheduled',
    'confirmed': 'Confirmed',
    'in-progress': 'In Progress',
    'completed': 'Completed',
    'cancelled': 'Cancelled',
    'no-show': 'No Show'
  };
  return statusMap[this.status] || this.status;
});

// Index for efficient queries
appointmentSchema.index({ patientId: 1, appointmentDate: 1 });
appointmentSchema.index({ doctorId: 1, appointmentDate: 1 });
appointmentSchema.index({ appointmentDate: 1, status: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ createdAt: -1 });
appointmentSchema.index({ doctorId: 1, status: 1, appointmentDate: -1 });
appointmentSchema.index({ patientId: 1, status: 1, appointmentDate: -1 });

// Static method to find appointments by patient
appointmentSchema.statics.findByPatient = function(patientId, options = {}) {
  const query = { patientId, isActive: true };
  if (options.status) query.status = options.status;
  if (options.date) {
    const startOfDay = new Date(options.date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(options.date);
    endOfDay.setHours(23, 59, 59, 999);
    query.appointmentDate = { $gte: startOfDay, $lte: endOfDay };
  }
  return this.find(query).populate('doctorId', 'name specialization');
};

// Static method to find appointments by doctor
appointmentSchema.statics.findByDoctor = function(doctorId, options = {}) {
  const query = { doctorId, isActive: true };
  if (options.status) query.status = options.status;
  if (options.date) {
    const startOfDay = new Date(options.date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(options.date);
    endOfDay.setHours(23, 59, 59, 999);
    query.appointmentDate = { $gte: startOfDay, $lte: endOfDay };
  }
  return this.find(query).populate('patientId', 'name age gender medicalRecordNumber');
};

// Static method to find upcoming appointments
appointmentSchema.statics.findUpcoming = function(userId, userType, limit = 10) {
  const query = { 
    appointmentDate: { $gte: new Date() },
    status: { $in: ['scheduled', 'confirmed'] },
    isActive: true
  };
  
  if (userType === 'patient') {
    query.patientId = userId;
  } else if (userType === 'doctor') {
    query.doctorId = userId;
  }
  
  return this.find(query)
    .populate(userType === 'patient' ? 'doctorId' : 'patientId')
    .sort({ appointmentDate: 1 })
    .limit(limit);
};

// Instance method to cancel appointment
appointmentSchema.methods.cancelAppointment = function(reason, cancelledBy) {
  this.status = 'cancelled';
  this.cancellationReason = reason;
  this.cancelledBy = cancelledBy;
  this.cancelledAt = new Date();
  return this.save();
};

// Instance method to reschedule appointment
appointmentSchema.methods.rescheduleAppointment = function(newDate, newTime, notes) {
  this.appointmentDate = newDate;
  this.appointmentTime = newTime;
  if (notes) this.notes = notes;
  this.status = 'scheduled';
  return this.save();
};

// Instance method to complete appointment
appointmentSchema.methods.completeAppointment = function(diagnosis, prescription, followUpDate) {
  this.status = 'completed';
  if (diagnosis) this.diagnosis = diagnosis;
  if (prescription) this.prescription = prescription;
  if (followUpDate) {
    this.followUpRequired = true;
    this.followUpDate = followUpDate;
  }
  return this.save();
};

// Pre-save middleware to validate appointment time conflicts
appointmentSchema.pre('save', async function(next) {
  if (this.isNew || this.isModified('appointmentDate') || this.isModified('appointmentTime') || this.isModified('doctorId')) {
    const existingAppointment = await this.constructor.findOne({
      doctorId: this.doctorId,
      appointmentDate: this.appointmentDate,
      appointmentTime: this.appointmentTime,
      status: { $in: ['scheduled', 'confirmed'] },
      _id: { $ne: this._id },
      isActive: true
    });

    if (existingAppointment) {
      return next(new Error('Doctor already has an appointment at this time'));
    }
  }
  next();
});

// Pre-validate: ensure patient and doctor references exist and are active
appointmentSchema.pre('validate', async function(next) {
  try {
    const patient = await Patient.findById(this.patientId);
    if (!patient || patient.isActive === false) {
      return next(new Error('Invalid patient reference or inactive patient'));
    }
    const doctor = await Doctor.findById(this.doctorId);
    if (!doctor || doctor.isActive === false) {
      return next(new Error('Invalid doctor reference or inactive doctor'));
    }
    // Optional: ensure doctor assigned to patient
    if (patient.assignedDoctorId && !patient.assignedDoctorId.equals(doctor._id)) {
      return next(new Error('Doctor is not assigned to this patient'));
    }
    next();
  } catch (e) {
    next(e);
  }
});

module.exports = mongoose.model('Appointment', appointmentSchema);