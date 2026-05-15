const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  disease: {
    type: String,
    required: [true, 'Predicted disease is required'],
    trim: true,
    maxlength: [120, 'Disease name cannot exceed 120 characters']
  },
  probability: {
    type: Number,
    required: [true, 'Probability is required'],
    min: [0, 'Probability cannot be less than 0'],
    max: [1, 'Probability cannot be greater than 1']
  },
  severity: {
    type: String,
    required: [true, 'Severity is required'],
    enum: {
      values: ['mild', 'moderate', 'severe'],
      message: 'Severity must be mild, moderate, or severe'
    }
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  recommendations: {
    type: String,
    required: [true, 'Recommendations are required'],
    trim: true,
    maxlength: [1000, 'Recommendations cannot exceed 1000 characters']
  }
}, { _id: false });

const userFeedbackSchema = new mongoose.Schema({
  wasAccurate: {
    type: Boolean,
    default: undefined
  },
  actualDiagnosis: {
    type: String,
    trim: true,
    maxlength: [200, 'Actual diagnosis cannot exceed 200 characters']
  }
}, { _id: false });

const symptomAnalysisSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: false, // Make optional - history can work without it
    index: true,
    validate: {
      validator: async function(patientId) {
        // Only validate if userId is provided
        if (!patientId) return true;
        try {
          const Patient = mongoose.model('Patient');
          const exists = await Patient.exists({ _id: patientId });
          return !!exists;
        } catch (e) {
          return false;
        }
      },
      message: 'Referenced patient does not exist'
    }
  },
  symptoms: {
    type: [{ type: String, lowercase: true, trim: true }],
    required: [true, 'At least one symptom is required'],
    validate: {
      validator: function(arr) {
        return Array.isArray(arr) && arr.length > 0 && arr.every(s => typeof s === 'string' && s.length > 0);
      },
      message: 'Symptoms must be a non-empty array of strings'
    }
  },
  age: {
    type: Number,
    min: [0, 'Age cannot be negative'],
    max: [150, 'Age cannot exceed 150']
  },
  gender: {
    type: String,
    enum: {
      values: ['male', 'female', 'other', 'prefer not to say'],
      message: 'Gender must be male, female, other, or prefer not to say'
    }
  },
  predictions: {
    type: [predictionSchema],
    default: []
  },
  userFeedback: {
    type: userFeedbackSchema,
    default: undefined
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Helpful indexes for querying by user and recency
symptomAnalysisSchema.index({ userId: 1, createdAt: -1 });
symptomAnalysisSchema.index({ timestamp: -1 });

// Ensure symptoms are normalized (lowercased & trimmed) if modified as a whole
symptomAnalysisSchema.pre('save', function(next) {
  if (this.isModified('symptoms') && Array.isArray(this.symptoms)) {
    this.symptoms = this.symptoms
      .filter(s => typeof s === 'string')
      .map(s => s.trim().toLowerCase())
      .filter(s => s.length > 0);
  }
  next();
});

module.exports = mongoose.model('SymptomAnalysis', symptomAnalysisSchema);


