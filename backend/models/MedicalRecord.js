const mongoose = require('mongoose');
const Patient = require('./Patient');
const Doctor = require('./Doctor');

const medicalRecordSchema = new mongoose.Schema({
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
  recordType: {
    type: String,
    required: [true, 'Record type is required'],
    enum: {
      values: [
        'consultation',
        'diagnosis',
        'prescription',
        'lab-result',
        'imaging',
        'surgery',
        'vaccination',
        'allergy-test',
        'follow-up',
        'emergency',
        'routine-checkup',
        'specialist-referral',
        'other'
      ],
      message: 'Record type must be one of: consultation, diagnosis, prescription, lab-result, imaging, surgery, vaccination, allergy-test, follow-up, emergency, routine-checkup, specialist-referral, other'
    }
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    minlength: [10, 'Description must be at least 10 characters'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  date: {
    type: Date,
    required: [true, 'Record date is required'],
    validate: {
      validator: function(date) {
        return date <= new Date();
      },
      message: 'Record date cannot be in the future'
    }
  },
  documents: [{
    fileName: {
      type: String,
      required: [true, 'File name is required'],
      trim: true,
      maxlength: [255, 'File name cannot exceed 255 characters']
    },
    fileUrl: {
      type: String,
      required: [true, 'File URL is required'],
      trim: true
    },
    fileType: {
      type: String,
      required: [true, 'File type is required'],
      enum: {
        values: ['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx', 'xls', 'xlsx', 'txt'],
        message: 'File type must be one of: pdf, jpg, jpeg, png, doc, docx, xls, xlsx, txt'
      }
    },
    fileSize: {
      type: Number,
      min: [0, 'File size cannot be negative'],
      max: [50 * 1024 * 1024, 'File size cannot exceed 50MB'] // 50MB limit
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  }],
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
  diagnosis: {
    primary: {
      type: String,
      trim: true,
      maxlength: [500, 'Primary diagnosis cannot exceed 500 characters']
    },
    secondary: [{
      type: String,
      trim: true,
      maxlength: [500, 'Secondary diagnosis cannot exceed 500 characters']
    }],
    icdCode: {
      type: String,
      trim: true,
      maxlength: [20, 'ICD code cannot exceed 20 characters']
    }
  },
  treatment: {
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
    procedures: [{
      name: {
        type: String,
        trim: true,
        maxlength: [200, 'Procedure name cannot exceed 200 characters']
      },
      date: Date,
      notes: {
        type: String,
        trim: true,
        maxlength: [500, 'Procedure notes cannot exceed 500 characters']
      }
    }],
    recommendations: [{
      type: String,
      trim: true,
      maxlength: [300, 'Recommendation cannot exceed 300 characters']
    }]
  },
  vitalSigns: {
    bloodPressure: {
      systolic: {
        type: Number,
        min: [50, 'Systolic pressure must be at least 50'],
        max: [300, 'Systolic pressure cannot exceed 300']
      },
      diastolic: {
        type: Number,
        min: [30, 'Diastolic pressure must be at least 30'],
        max: [200, 'Diastolic pressure cannot exceed 200']
      }
    },
    heartRate: {
      type: Number,
      min: [30, 'Heart rate must be at least 30'],
      max: [200, 'Heart rate cannot exceed 200']
    },
    temperature: {
      type: Number,
      min: [90, 'Temperature must be at least 90°F'],
      max: [110, 'Temperature cannot exceed 110°F']
    },
    weight: {
      type: Number,
      min: [1, 'Weight must be at least 1 kg'],
      max: [500, 'Weight cannot exceed 500 kg']
    },
    height: {
      type: Number,
      min: [30, 'Height must be at least 30 cm'],
      max: [300, 'Height cannot exceed 300 cm']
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
        return date > this.date;
      },
      message: 'Follow-up date must be after record date'
    }
  },
  followUpNotes: {
    type: String,
    trim: true,
    maxlength: [500, 'Follow-up notes cannot exceed 500 characters']
  },
  isConfidential: {
    type: Boolean,
    default: false
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot exceed 50 characters']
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
  // Audit trail for regulatory compliance (immutable snapshots of prior states)
  // NOTE: This stores prior snapshots to support audits/data retention. Review with legal for PHI handling, retention periods, and access controls.
  history: [{
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // who performed the change
    operation: { type: String, enum: ['create', 'update', 'archive', 'restore'], required: true },
    previousSnapshot: { type: Object }, // prior state (consider encrypting or using redaction per legal guidance)
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for document count
medicalRecordSchema.virtual('documentCount').get(function() {
  return this.documents.length;
});

// Virtual for formatted date
medicalRecordSchema.virtual('formattedDate').get(function() {
  return this.date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
});

// Virtual for BMI calculation
medicalRecordSchema.virtual('bmi').get(function() {
  if (this.vitalSigns.weight && this.vitalSigns.height) {
    const heightInMeters = this.vitalSigns.height / 100;
    return (this.vitalSigns.weight / (heightInMeters * heightInMeters)).toFixed(1);
  }
  return null;
});

// Index for efficient queries
medicalRecordSchema.index({ patientId: 1, date: -1 });
medicalRecordSchema.index({ doctorId: 1, date: -1 });
medicalRecordSchema.index({ recordType: 1 });
medicalRecordSchema.index({ date: -1 });
medicalRecordSchema.index({ isActive: 1 });

// Field-level encryption for sensitive medical record data (optional)
// Requires env vars: MONGO_ENCRYPTION_KEY and MONGO_SIGNING_KEY
try {
  const encKey = process.env.MONGO_ENCRYPTION_KEY;
  const sigKey = process.env.MONGO_SIGNING_KEY;
  if (encKey && sigKey) {
    // Lazy-require to avoid hard dependency in dev envs
    // eslint-disable-next-line global-require
    const encrypt = require('mongoose-encryption');
    medicalRecordSchema.plugin(encrypt, {
      encryptionKey: encKey,
      signingKey: sigKey,
      encryptedFields: [
        'description',
        'diagnosis',
        'treatment',
        'vitalSigns',
        'followUpNotes',
        'recommendations'
      ]
    });
  }
} catch (e) {
  // Proceed without encryption if module/keys unavailable
}

// Static method to find records by patient
medicalRecordSchema.statics.findByPatient = function(patientId, options = {}) {
  const query = { patientId, isActive: true };
  if (options.recordType) query.recordType = options.recordType;
  if (options.dateFrom) query.date = { $gte: options.dateFrom };
  if (options.dateTo) {
    query.date = { ...query.date, $lte: options.dateTo };
  }
  return this.find(query).populate('doctorId', 'name specialization');
};

// Static method to find records by doctor
medicalRecordSchema.statics.findByDoctor = function(doctorId, options = {}) {
  const query = { doctorId, isActive: true };
  if (options.recordType) query.recordType = options.recordType;
  if (options.patientId) query.patientId = options.patientId;
  return this.find(query).populate('patientId', 'name age gender medicalRecordNumber');
};

// Instance method to add document
medicalRecordSchema.methods.addDocument = function(documentData) {
  this.documents.push(documentData);
  return this.save();
};

// Instance method to remove document
medicalRecordSchema.methods.removeDocument = function(documentId) {
  this.documents = this.documents.filter(doc => !doc._id.equals(documentId));
  return this.save();
};

// Instance method to update vital signs
medicalRecordSchema.methods.updateVitalSigns = function(vitalSignsData) {
  this.vitalSigns = { ...this.vitalSigns, ...vitalSignsData };
  return this.save();
};

// Pre-save middleware to validate doctor-patient relationship
medicalRecordSchema.pre('save', async function(next) {
  if (this.isNew) {
    const Patient = mongoose.model('Patient');
    const patient = await Patient.findById(this.patientId);
    
    if (patient && patient.assignedDoctorId && !patient.assignedDoctorId.equals(this.doctorId)) {
      return next(new Error('Doctor is not assigned to this patient'));
    }
  }
  next();
});

// Pre-validate: ensure patient/doctor exist and active
medicalRecordSchema.pre('validate', async function(next) {
  try {
    const patient = await Patient.findById(this.patientId);
    if (!patient || patient.isActive === false) {
      return next(new Error('Invalid patient reference or inactive patient'));
    }
    const doctor = await Doctor.findById(this.doctorId);
    if (!doctor || doctor.isActive === false) {
      return next(new Error('Invalid doctor reference or inactive doctor'));
    }
    next();
  } catch (e) {
    next(e);
  }
});

module.exports = mongoose.model('MedicalRecord', medicalRecordSchema);
