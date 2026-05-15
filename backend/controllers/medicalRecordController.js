const MedicalRecord = require('../models/MedicalRecord');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

// Get all medical records (with filtering)
const getAllMedicalRecords = async (req, res) => {
  try {
    const { page = 1, limit = 10, patientId, doctorId, recordType, dateFrom, dateTo } = req.query;
    const query = { isActive: true };

    // Add filters
    if (patientId) query.patientId = patientId;
    if (doctorId) query.doctorId = doctorId;
    if (recordType) query.recordType = recordType;
    if (dateFrom) query.date = { $gte: new Date(dateFrom) };
    if (dateTo) {
      query.date = { ...query.date, $lte: new Date(dateTo) };
    }

    const medicalRecords = await MedicalRecord.find({ ...query, isDeleted: false })
      .populate('patientId', 'name age gender medicalRecordNumber')
      .populate('doctorId', 'name specialization')
      .populate('documents.uploadedBy', 'name')
      .sort({ date: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await MedicalRecord.countDocuments({ ...query, isDeleted: false });

    res.status(200).json({
      success: true,
      data: medicalRecords,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRecords: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching medical records',
      error: error.message
    });
  }
};

// Get medical record by ID
const getMedicalRecordById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const medicalRecord = await MedicalRecord.findById(id)
      .populate('patientId', 'name age gender medicalRecordNumber contactInfo')
      .populate('doctorId', 'name specialization contactInfo qualifications')
      .populate('documents.uploadedBy', 'name email');

    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: 'Medical record not found'
      });
    }

    res.status(200).json({
      success: true,
      data: medicalRecord
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching medical record',
      error: error.message
    });
  }
};

// Create new medical record
const createMedicalRecord = async (req, res) => {
  try {
    const {
      patientId,
      recordType,
      description,
      date,
      documents,
      doctorId,
      diagnosis,
      treatment,
      vitalSigns,
      followUpRequired,
      followUpDate,
      followUpNotes,
      isConfidential,
      tags
    } = req.body;

    // Validate required fields
    if (!patientId || !recordType || !description || !date || !doctorId) {
      return res.status(400).json({
        success: false,
        message: 'Patient ID, record type, description, date, and doctor ID are required'
      });
    }

    // Check if patient exists
    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(400).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
      return res.status(400).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Validate doctor-patient relationship
    if (patient.assignedDoctorId && !patient.assignedDoctorId.equals(doctorId)) {
      return res.status(400).json({
        success: false,
        message: 'Doctor is not assigned to this patient'
      });
    }

    // Validate date is not in the future
    const recordDate = new Date(date);
    if (recordDate > new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Record date cannot be in the future'
      });
    }

    const medicalRecord = new MedicalRecord({
      patientId,
      recordType,
      description,
      date: recordDate,
      documents: documents || [],
      doctorId,
      diagnosis: diagnosis || {},
      treatment: treatment || {},
      vitalSigns: vitalSigns || {},
      followUpRequired: followUpRequired || false,
      followUpDate: followUpDate ? new Date(followUpDate) : undefined,
      followUpNotes: followUpNotes || '',
      isConfidential: isConfidential || false,
      tags: tags || []
    });

    await medicalRecord.save();
    await medicalRecord.populate('patientId', 'name age gender medicalRecordNumber');
    await medicalRecord.populate('doctorId', 'name specialization');

    res.status(201).json({
      success: true,
      message: 'Medical record created successfully',
      data: medicalRecord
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
      message: 'Error creating medical record',
      error: error.message
    });
  }
};

// Update medical record
const updateMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.createdAt;
    delete updateData.patientId; // Use separate endpoint for patient changes
    delete updateData.doctorId; // Use separate endpoint for doctor changes

    // If updating date, validate it's not in the future
    if (updateData.date) {
      const recordDate = new Date(updateData.date);
      if (recordDate > new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Record date cannot be in the future'
        });
      }
    }

    // Load current to capture previous snapshot for audit trail
    const current = await MedicalRecord.findById(id);
    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Medical record not found'
      });
    }

    const medicalRecord = await MedicalRecord.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('patientId', 'name age gender medicalRecordNumber')
    .populate('doctorId', 'name specialization');

    // Append audit history entry (previous snapshot)
    try {
      await MedicalRecord.findByIdAndUpdate(id, {
        $push: {
          history: {
            changedAt: new Date(),
            changedBy: req.user?.id,
            operation: 'update',
            previousSnapshot: current.toObject()
          }
        }
      });
    } catch (e) {
      // Do not block main flow on history failure
      console.error('MedicalRecord history append failed:', e.message);
    }

    res.status(200).json({
      success: true,
      message: 'Medical record updated successfully',
      data: medicalRecord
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
      message: 'Error updating medical record',
      error: error.message
    });
  }
};

// Delete medical record (soft delete)
const deleteMedicalRecord = async (req, res) => {
  try {
    const { id } = req.params;

    // Load current to capture previous snapshot for audit trail
    const current = await MedicalRecord.findById(id);
    if (!current) {
      return res.status(404).json({
        success: false,
        message: 'Medical record not found'
      });
    }

    const medicalRecord = await MedicalRecord.findByIdAndUpdate(
      id,
      { isActive: false, isDeleted: true, archivedAt: new Date() },
      { new: true }
    );

    // Append archive action to history
    try {
      await MedicalRecord.findByIdAndUpdate(id, {
        $push: {
          history: {
            changedAt: new Date(),
            changedBy: req.user?.id,
            operation: 'archive',
            previousSnapshot: current.toObject()
          }
        }
      });
    } catch (e) {
      console.error('MedicalRecord archive history append failed:', e.message);
    }

    res.status(200).json({
      success: true,
      message: 'Medical record deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting medical record',
      error: error.message
    });
  }
};

// Get medical records by patient
const getMedicalRecordsByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { page = 1, limit = 10, recordType, dateFrom, dateTo } = req.query;

    const medicalRecords = await MedicalRecord.findByPatient(patientId, {
      recordType,
      dateFrom: dateFrom ? new Date(dateFrom) : undefined,
      dateTo: dateTo ? new Date(dateTo) : undefined
    })
    .populate('doctorId', 'name specialization')
    .populate('documents.uploadedBy', 'name')
    .sort({ date: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await MedicalRecord.countDocuments({
      patientId,
      isActive: true,
      ...(recordType && { recordType }),
      ...(dateFrom && { date: { $gte: new Date(dateFrom) } }),
      ...(dateTo && { date: { $lte: new Date(dateTo) } })
    });

    res.status(200).json({
      success: true,
      data: medicalRecords,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRecords: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching patient medical records',
      error: error.message
    });
  }
};

// Get medical records by doctor
const getMedicalRecordsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { page = 1, limit = 10, patientId, recordType } = req.query;

    const medicalRecords = await MedicalRecord.findByDoctor(doctorId, {
      patientId,
      recordType
    })
    .populate('patientId', 'name age gender medicalRecordNumber')
    .populate('documents.uploadedBy', 'name')
    .sort({ date: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);

    const total = await MedicalRecord.countDocuments({
      doctorId,
      isActive: true,
      ...(patientId && { patientId }),
      ...(recordType && { recordType })
    });

    res.status(200).json({
      success: true,
      data: medicalRecords,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRecords: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor medical records',
      error: error.message
    });
  }
};

// Add document to medical record
const addDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const documentData = req.body;

    if (!documentData.fileName || !documentData.fileUrl || !documentData.fileType) {
      return res.status(400).json({
        success: false,
        message: 'File name, URL, and type are required'
      });
    }

    const medicalRecord = await MedicalRecord.findById(id);
    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: 'Medical record not found'
      });
    }

    // Add uploadedBy from authenticated user
    documentData.uploadedBy = req.user.id;

    await medicalRecord.addDocument(documentData);
    await medicalRecord.populate('documents.uploadedBy', 'name email');

    res.status(200).json({
      success: true,
      message: 'Document added successfully',
      data: medicalRecord
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding document',
      error: error.message
    });
  }
};

// Remove document from medical record
const removeDocument = async (req, res) => {
  try {
    const { id, documentId } = req.params;

    const medicalRecord = await MedicalRecord.findById(id);
    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: 'Medical record not found'
      });
    }

    await medicalRecord.removeDocument(documentId);

    res.status(200).json({
      success: true,
      message: 'Document removed successfully',
      data: medicalRecord
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing document',
      error: error.message
    });
  }
};

// Update vital signs
const updateVitalSigns = async (req, res) => {
  try {
    const { id } = req.params;
    const vitalSignsData = req.body;

    const medicalRecord = await MedicalRecord.findById(id);
    if (!medicalRecord) {
      return res.status(404).json({
        success: false,
        message: 'Medical record not found'
      });
    }

    await medicalRecord.updateVitalSigns(vitalSignsData);

    res.status(200).json({
      success: true,
      message: 'Vital signs updated successfully',
      data: medicalRecord
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating vital signs',
      error: error.message
    });
  }
};

// Get medical record statistics
const getMedicalRecordStats = async (req, res) => {
  try {
    const { patientId } = req.params;

    const stats = await MedicalRecord.aggregate([
      { $match: { patientId: mongoose.Types.ObjectId(patientId), isActive: true } },
      {
        $group: {
          _id: '$recordType',
          count: { $sum: 1 },
          latestDate: { $max: '$date' }
        }
      },
      { $sort: { count: -1 } }
    ]);

    const totalRecords = await MedicalRecord.countDocuments({
      patientId,
      isActive: true
    });

    res.status(200).json({
      success: true,
      data: {
        totalRecords,
        recordsByType: stats
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching medical record statistics',
      error: error.message
    });
  }
};

module.exports = {
  getAllMedicalRecords,
  getMedicalRecordById,
  createMedicalRecord,
  updateMedicalRecord,
  deleteMedicalRecord,
  getMedicalRecordsByPatient,
  getMedicalRecordsByDoctor,
  addDocument,
  removeDocument,
  updateVitalSigns,
  getMedicalRecordStats
};
