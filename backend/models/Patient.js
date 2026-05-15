const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Patient name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [0, 'Age cannot be negative'],
    max: [150, 'Age cannot exceed 150 years']
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: {
      values: ['male', 'female', 'other'],
      message: 'Gender must be male, female, or other'
    }
  },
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
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email'],
      trim: true
    }
  },
  medicalHistory: [{
    type: String,
    trim: true,
    maxlength: [500, 'Medical history entry cannot exceed 500 characters']
  }],
  assignedDoctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor',
    required: [true, 'Assigned doctor is required'],
    validate: {
      validator: async function(doctorId) {
        const Doctor = mongoose.model('Doctor');
        const doctor = await Doctor.findById(doctorId);
        return doctor !== null;
      },
      message: 'Assigned doctor does not exist'
    }
  },
  medicalRecordNumber: {
    type: String,
    unique: true,
    sparse: true
  },
  emergencyContact: {
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Emergency contact name cannot exceed 100 characters']
    },
    phone: {
      type: String,
      match: [/^\+?[\d\s-()]+$/, 'Please enter a valid phone number'],
      trim: true
    },
    relationship: {
      type: String,
      trim: true,
      maxlength: [50, 'Relationship cannot exceed 50 characters']
    }
  },
  allergies: [{
    type: String,
    trim: true,
    maxlength: [200, 'Allergy description cannot exceed 200 characters']
  }],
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
    }
  }],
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
  },
  // Audit trail of patient record changes (PII). Contains previous snapshots.
  // NOTE: This may include PHI/PII. Review with legal for HIPAA/GDPR compliance and retention policies.
  history: [{
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    operation: { type: String, enum: ['create', 'update', 'archive', 'restore'], required: true },
    previousSnapshot: { type: Object }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Generate medical record number before saving
patientSchema.pre('save', async function(next) {
  if (!this.medicalRecordNumber) {
    const count = await this.constructor.countDocuments();
    this.medicalRecordNumber = `MRN${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

// Virtual for full contact info
patientSchema.virtual('fullContactInfo').get(function() {
  return `${this.contactInfo.email} | ${this.contactInfo.phone}`;
});

// Index for efficient queries
patientSchema.index({ name: 1 });
patientSchema.index({ assignedDoctorId: 1 });
// medicalRecordNumber index is created automatically by unique: true
// Additional indexes for frequent queries/filters
patientSchema.index({ 'contactInfo.email': 1 });
patientSchema.index({ 'contactInfo.phone': 1 });
patientSchema.index({ gender: 1 });
patientSchema.index({ age: 1 });
patientSchema.index({ isActive: 1 });

// Field-level encryption for sensitive patient data (optional)
// Requires env vars: MONGO_ENCRYPTION_KEY (32 bytes) and MONGO_SIGNING_KEY (64 bytes)
try {
  const encKey = process.env.MONGO_ENCRYPTION_KEY;
  const sigKey = process.env.MONGO_SIGNING_KEY;
  if (encKey && sigKey) {
    // Lazy-require to avoid hard dependency in dev envs
    // eslint-disable-next-line global-require
    const encrypt = require('mongoose-encryption');
    patientSchema.plugin(encrypt, {
      encryptionKey: encKey,
      signingKey: sigKey,
      encryptedFields: [
        'contactInfo.phone',
        'medicalHistory',
        'emergencyContact',
        'allergies',
        'medications'
      ]
    });
  }
} catch (e) {
  // Proceed without encryption if module/keys unavailable
}

// Static method to find patients by doctor
patientSchema.statics.findByDoctor = function(doctorId) {
  return this.find({ assignedDoctorId: doctorId, isActive: true });
};

// Instance method to add medical history entry
patientSchema.methods.addMedicalHistory = function(entry) {
  this.medicalHistory.push(entry);
  return this.save();
};

// Instance method to add allergy
patientSchema.methods.addAllergy = function(allergy) {
  this.allergies.push(allergy);
  return this.save();
};

module.exports = mongoose.model('Patient', patientSchema);