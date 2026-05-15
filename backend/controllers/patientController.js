const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

// Get all patients
const getAllPatients = async (req, res) => {
  try {
    const { page: pageParam = 1, limit: limitParam = 10, search, doctorId, gender, ageMin, ageMax, hasMedicalHistory } = req.query;
    
    // Parse pagination parameters to integers
    const page = parseInt(pageParam, 10) || 1;
    const limit = parseInt(limitParam, 10) || 10;
    
    // Build query - admin can see all patients unless status filter is specified
    const query = {};
    const { status } = req.query;
    const userRole = req.user?.role || 'unknown';
    
    // Handle status filter if provided
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    } else {
      // If no status filter and user is not admin, only show active patients
      if (userRole !== 'admin') {
        query.isActive = true;
      }
      // Admin without status filter sees all patients (no isActive filter)
    }
    
    const andConditions = [];

    // Add search functionality
    if (search) {
      andConditions.push({
        $or: [
          { name: { $regex: search, $options: 'i' } },
          { medicalRecordNumber: { $regex: search, $options: 'i' } },
          { 'contactInfo.email': { $regex: search, $options: 'i' } }
        ]
      });
    }

    // Filter by doctor if specified
    if (doctorId) {
      query.assignedDoctorId = doctorId;
    }

    // Filter by gender if specified
    if (gender) {
      query.gender = gender;
    }

    // Filter by age range if specified
    if (ageMin || ageMax) {
      query.age = {};
      if (ageMin) {
        query.age.$gte = parseInt(ageMin, 10);
      }
      if (ageMax) {
        query.age.$lte = parseInt(ageMax, 10);
      }
    }

    // Filter by medical history if specified
    if (hasMedicalHistory === 'true') {
      // Patients with non-empty medical history
      query.medicalHistory = { $exists: true, $ne: [] };
    } else if (hasMedicalHistory === 'false') {
      // Patients with no medical history
      andConditions.push({
        $or: [
          { medicalHistory: { $exists: false } },
          { medicalHistory: [] },
          { medicalHistory: { $size: 0 } }
        ]
      });
    }

    // Combine all conditions using $and if we have any $or conditions
    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const patients = await Patient.find({ ...query, isDeleted: false })
      .populate('assignedDoctorId', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip((page - 1) * limit);

    const total = await Patient.countDocuments({ ...query, isDeleted: false });

    const response = {
      success: true,
      data: patients,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalPatients: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    };

    res.status(200).json(response);
  } catch (error) {
    console.error('Error in getAllPatients:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching patients',
      error: error.message
    });
  }
};

// Get patient by ID
const getPatientById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const patient = await Patient.findById(id)
      .populate('assignedDoctorId', 'name specialization email phone');

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    res.status(200).json({
      success: true,
      data: patient
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching patient',
      error: error.message
    });
  }
};

// Create new patient
const createPatient = async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      contactInfo,
      medicalHistory,
      assignedDoctorId,
      emergencyContact,
      allergies,
      medications
    } = req.body;

    // Validate required fields
    if (!name || !age || !gender || !contactInfo || !assignedDoctorId) {
      return res.status(400).json({
        success: false,
        message: 'Name, age, gender, contact info, and assigned doctor are required'
      });
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(assignedDoctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Assigned doctor not found'
      });
    }

    // Check if patient with same email already exists
    const existingPatient = await Patient.findOne({ 'contactInfo.email': contactInfo.email });
    if (existingPatient) {
      return res.status(400).json({
        success: false,
        message: 'Patient with this email already exists'
      });
    }

    const patient = new Patient({
      name,
      age,
      gender,
      contactInfo,
      medicalHistory: medicalHistory || [],
      assignedDoctorId,
      emergencyContact: emergencyContact || {},
      allergies: allergies || [],
      medications: medications || []
    });

    await patient.save();
    await patient.populate('assignedDoctorId', 'name specialization');

    res.status(201).json({
      success: true,
      message: 'Patient created successfully',
      data: patient
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error creating patient',
      error: error.message
    });
  }
};

// Update patient
const updatePatient = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.medicalRecordNumber;
    delete updateData.createdAt;

    // If updating assigned doctor, validate doctor exists
    if (updateData.assignedDoctorId) {
      const doctor = await Doctor.findById(updateData.assignedDoctorId);
      if (!doctor) {
        return res.status(400).json({
          success: false,
          message: 'Assigned doctor not found'
        });
      }
    }

    // If updating email, check for duplicates
    if (updateData.contactInfo?.email) {
      const existingPatient = await Patient.findOne({
        'contactInfo.email': updateData.contactInfo.email,
        _id: { $ne: id }
      });
      if (existingPatient) {
        return res.status(400).json({
          success: false,
          message: 'Patient with this email already exists'
        });
      }
    }

    // Fetch current patient to detect doctor reassignment
    const currentPatient = await Patient.findById(id);
    if (!currentPatient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    const oldDoctorId = currentPatient.assignedDoctorId ? currentPatient.assignedDoctorId.toString() : null;
    const newDoctorId = updateData.assignedDoctorId ? String(updateData.assignedDoctorId) : oldDoctorId;

    const patient = await Patient.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('assignedDoctorId', 'name specialization');

    // If doctor changed, update doctor assignment lists
    if (newDoctorId && oldDoctorId !== newDoctorId) {
      try {
        if (oldDoctorId) {
          const oldDoctor = await Doctor.findById(oldDoctorId);
          if (oldDoctor) {
            await oldDoctor.removePatientAssignment(id);
          }
        }
        const newDoctor = await Doctor.findById(newDoctorId);
        if (newDoctor) {
          await newDoctor.assignPatient(id);
        }
      } catch (e) {
        // Non-fatal: log and continue
        console.error('Error updating doctor assignment lists:', e.message);
      }
    }

    if (!patient) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    // Append patient history entry with prior snapshot
    try {
      await Patient.findByIdAndUpdate(id, {
        $push: {
          history: {
            changedAt: new Date(),
            changedBy: req.user?.id,
            operation: 'update',
            previousSnapshot: currentPatient.toObject()
          }
        }
      });
    } catch (e) {
      console.error('Patient history append failed:', e.message);
    }

    res.status(200).json({
      success: true,
      message: 'Patient updated successfully',
      data: patient
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Error updating patient',
      error: error.message
    });
  }
};

// Delete patient (soft delete)
const deletePatient = async (req, res) => {
  try {
    const { id } = req.params;

    const patient = await Patient.findByIdAndUpdate(
      id,
      { isActive: false, isDeleted: true, archivedAt: new Date() },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Cascade soft delete to related appointments and medical records
    try {
      const { cascadeSoftDeleteForPatient } = require('../utils/cascade');
      await cascadeSoftDeleteForPatient(id);
    } catch (e) {
      console.error('Cascade soft delete failed for patient:', e.message);
    }

    res.status(200).json({
      success: true,
      message: 'Patient deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting patient',
      error: error.message
    });
  }
};

// Add medical history entry
const addMedicalHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const { entry } = req.body;

    if (!entry) {
      return res.status(400).json({
        success: false,
        message: 'Medical history entry is required'
      });
    }

    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    await patient.addMedicalHistory(entry);

    res.status(200).json({
      success: true,
      message: 'Medical history entry added successfully',
      data: patient
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding medical history',
      error: error.message
    });
  }
};

// Add allergy
const addAllergy = async (req, res) => {
  try {
    const { id } = req.params;
    const { allergy } = req.body;

    if (!allergy) {
      return res.status(400).json({
        success: false,
        message: 'Allergy information is required'
      });
    }

    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    await patient.addAllergy(allergy);

    res.status(200).json({
      success: true,
      message: 'Allergy added successfully',
      data: patient
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding allergy',
      error: error.message
    });
  }
};

// Get patients by doctor
const getPatientsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const patients = await Patient.findByDoctor(doctorId)
      .populate('assignedDoctorId', 'name specialization')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Patient.countDocuments({ assignedDoctorId: doctorId, isActive: true });

    res.status(200).json({
      success: true,
      data: patients,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalPatients: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching patients by doctor',
      error: error.message
    });
  }
};

module.exports = {
  getAllPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
  addMedicalHistory,
  addAllergy,
  getPatientsByDoctor
};
