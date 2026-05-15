const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

// Middleware to check if user has access to medical records
const checkMedicalRecordAccess = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Admin has access to all records
    if (userRole === 'admin') {
      return next();
    }

    // For specific record access
    if (id) {
      const MedicalRecord = require('../models/MedicalRecord');
      const medicalRecord = await MedicalRecord.findById(id)
        .populate('patientId')
        .populate('doctorId');

      if (!medicalRecord) {
        return res.status(404).json({
          success: false,
          message: 'Medical record not found'
        });
      }

      // Doctor can access records of their assigned patients
      if (userRole === 'doctor') {
        const doctor = await Doctor.findOne({ userId });
        if (doctor && doctor._id.equals(medicalRecord.doctorId._id)) {
          return next();
        }

        // Check if doctor is assigned to the patient
        const patient = await Patient.findById(medicalRecord.patientId._id);
        if (patient && patient.assignedDoctorId && patient.assignedDoctorId.equals(doctor._id)) {
          return next();
        }
      }

      // Patient can access their own records
      if (userRole === 'patient') {
        const patient = await Patient.findOne({ userId });
        if (patient && patient._id.equals(medicalRecord.patientId._id)) {
          return next();
        }
      }

      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to access this medical record.'
      });
    }

    // For patient-specific routes
    if (req.params.patientId) {
      const patientId = req.params.patientId;

      if (userRole === 'patient') {
        const patient = await Patient.findOne({ userId });
        if (patient && patient._id.equals(patientId)) {
          return next();
        }
      }

      if (userRole === 'doctor') {
        const doctor = await Doctor.findOne({ userId });
        const patient = await Patient.findById(patientId);
        
        if (doctor && patient && patient.assignedDoctorId && patient.assignedDoctorId.equals(doctor._id)) {
          return next();
        }
      }

      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to access these medical records.'
      });
    }

    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking medical record access',
      error: error.message
    });
  }
};

module.exports = { checkMedicalRecordAccess };
