const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Doctor name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  specialization: {
    type: String,
    required: [true, 'Specialization is required'],
    trim: true,
    maxlength: [100, 'Specialization cannot exceed 100 characters']
  },
  availability: [{
    date: {
      type: Date,
      required: [true, 'Availability date is required']
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please enter a valid time format (HH:MM)']
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    maxAppointments: {
      type: Number,
      default: 10,
      min: [1, 'Maximum appointments must be at least 1'],
      max: [50, 'Maximum appointments cannot exceed 50']
    }
  }],
  contactInfo: {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\+?[\d\s-()]+$/, 'Please enter a valid phone number'],
      trim: true
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email'],
      trim: true
    },
    address: {
      street: {
        type: String,
        trim: true,
        maxlength: [200, 'Street address cannot exceed 200 characters']
      },
      city: {
        type: String,
        trim: true,
        maxlength: [100, 'City cannot exceed 100 characters']
      },
      state: {
        type: String,
        trim: true,
        maxlength: [100, 'State cannot exceed 100 characters']
      },
      zipCode: {
        type: String,
        trim: true,
        maxlength: [20, 'Zip code cannot exceed 20 characters']
      },
      country: {
        type: String,
        trim: true,
        maxlength: [100, 'Country cannot exceed 100 characters']
      }
    }
  },
  assignedPatients: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient'
  }],
  licenseNumber: {
    type: String,
    required: [true, 'Medical license number is required'],
    unique: true,
    trim: true,
    maxlength: [50, 'License number cannot exceed 50 characters']
  },
  experience: {
    type: Number,
    required: [true, 'Years of experience is required'],
    min: [0, 'Experience cannot be negative'],
    max: [50, 'Experience cannot exceed 50 years']
  },
  consultationFee: {
    type: Number,
    required: [true, 'Consultation fee is required'],
    min: [0, 'Consultation fee cannot be negative']
  },
  qualifications: [{
    degree: {
      type: String,
      trim: true,
      maxlength: [100, 'Degree cannot exceed 100 characters']
    },
    institution: {
      type: String,
      trim: true,
      maxlength: [200, 'Institution name cannot exceed 200 characters']
    },
    year: {
      type: Number,
      min: [1900, 'Year must be after 1900'],
      max: [new Date().getFullYear(), 'Year cannot be in the future']
    }
  }],
  bio: {
    type: String,
    trim: true,
    maxlength: [1000, 'Bio cannot exceed 1000 characters']
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    }
  },
  isVerified: {
    type: Boolean,
    default: false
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

// Virtual for full address
doctorSchema.virtual('fullAddress').get(function() {
  const addr = this.contactInfo.address;
  if (!addr) return '';
  
  const parts = [addr.street, addr.city, addr.state, addr.zipCode, addr.country]
    .filter(part => part && part.trim());
  return parts.join(', ');
});

// Virtual for patient count
doctorSchema.virtual('patientCount').get(function() {
  return this.assignedPatients ? this.assignedPatients.length : 0;
});

// Index for efficient queries
doctorSchema.index({ name: 1 });
doctorSchema.index({ specialization: 1 });
// contactInfo.email index is created automatically by unique: true
// licenseNumber index is created automatically by unique: true
doctorSchema.index({ isActive: 1 });
doctorSchema.index({ 'contactInfo.phone': 1 });
doctorSchema.index({ rating: -1 });

// Static method to find doctors by specialization
doctorSchema.statics.findBySpecialization = function(specialization) {
  return this.find({ specialization: new RegExp(specialization, 'i'), isActive: true });
};

// Static method to find available doctors
doctorSchema.statics.findAvailable = function(date, time) {
  return this.find({
    isActive: true,
    'availability.date': date,
    'availability.startTime': { $lte: time },
    'availability.endTime': { $gte: time },
    'availability.isAvailable': true
  });
};

// Instance method to add availability
doctorSchema.methods.addAvailability = function(availabilityData) {
  this.availability.push(availabilityData);
  return this.save();
};

// Instance method to update availability
doctorSchema.methods.updateAvailability = function(availabilityId, updateData) {
  const availability = this.availability.id(availabilityId);
  if (availability) {
    Object.assign(availability, updateData);
    return this.save();
  }
  throw new Error('Availability not found');
};

// Instance method to assign patient
doctorSchema.methods.assignPatient = function(patientId) {
  if (!this.assignedPatients.includes(patientId)) {
    this.assignedPatients.push(patientId);
    return this.save();
  }
  return Promise.resolve(this);
};

// Instance method to remove patient assignment
doctorSchema.methods.removePatientAssignment = function(patientId) {
  this.assignedPatients = this.assignedPatients.filter(id => !id.equals(patientId));
  return this.save();
};

module.exports = mongoose.model('Doctor', doctorSchema);