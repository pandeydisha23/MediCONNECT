const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');

// Get all doctors
const getAllDoctors = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, specialization } = req.query;
    const query = { isActive: true };

    // Add search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialization: { $regex: search, $options: 'i' } },
        { 'contactInfo.email': { $regex: search, $options: 'i' } },
        { licenseNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by specialization
    if (specialization) {
      query.specialization = new RegExp(specialization, 'i');
    }

    const doctors = await Doctor.find({ ...query, isDeleted: false })
      .populate('assignedPatients', 'name age gender medicalRecordNumber')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Doctor.countDocuments({ ...query, isDeleted: false });

    res.status(200).json({
      success: true,
      data: doctors,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalDoctors: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctors',
      error: error.message
    });
  }
};

// Get doctor by ID
const getDoctorById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const doctor = await Doctor.findById(id)
      .populate('assignedPatients', 'name age gender medicalRecordNumber contactInfo');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    res.status(200).json({
      success: true,
      data: doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor',
      error: error.message
    });
  }
};

// Create new doctor
const createDoctor = async (req, res) => {
  try {
    const {
      name,
      specialization,
      availability,
      contactInfo,
      licenseNumber,
      experience,
      consultationFee,
      qualifications,
      bio
    } = req.body;

    // Validate required fields
    if (!name || !specialization || !contactInfo || !licenseNumber || !experience || !consultationFee) {
      return res.status(400).json({
        success: false,
        message: 'Name, specialization, contact info, license number, experience, and consultation fee are required'
      });
    }

    // Check if doctor with same email already exists
    const existingDoctor = await Doctor.findOne({ 'contactInfo.email': contactInfo.email });
    if (existingDoctor) {
      return res.status(400).json({
        success: false,
        message: 'Doctor with this email already exists'
      });
    }

    // Check if license number already exists
    const existingLicense = await Doctor.findOne({ licenseNumber });
    if (existingLicense) {
      return res.status(400).json({
        success: false,
        message: 'Doctor with this license number already exists'
      });
    }

    const doctor = new Doctor({
      name,
      specialization,
      availability: availability || [],
      contactInfo,
      assignedPatients: [],
      licenseNumber,
      experience,
      consultationFee,
      qualifications: qualifications || [],
      bio: bio || ''
    });

    await doctor.save();

    res.status(201).json({
      success: true,
      message: 'Doctor created successfully',
      data: doctor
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
      message: 'Error creating doctor',
      error: error.message
    });
  }
};

// Update doctor
const updateDoctor = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.createdAt;
    delete updateData.assignedPatients; // Use separate endpoint for patient assignment

    // If updating email, check for duplicates
    if (updateData.contactInfo?.email) {
      const existingDoctor = await Doctor.findOne({
        'contactInfo.email': updateData.contactInfo.email,
        _id: { $ne: id }
      });
      if (existingDoctor) {
        return res.status(400).json({
          success: false,
          message: 'Doctor with this email already exists'
        });
      }
    }

    // If updating license number, check for duplicates
    if (updateData.licenseNumber) {
      const existingLicense = await Doctor.findOne({
        licenseNumber: updateData.licenseNumber,
        _id: { $ne: id }
      });
      if (existingLicense) {
        return res.status(400).json({
          success: false,
          message: 'Doctor with this license number already exists'
        });
      }
    }

    const doctor = await Doctor.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('assignedPatients', 'name age gender medicalRecordNumber');

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Doctor updated successfully',
      data: doctor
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
      message: 'Error updating doctor',
      error: error.message
    });
  }
};

// Delete doctor (soft delete)
const deleteDoctor = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if doctor has assigned patients
    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    if (doctor.assignedPatients.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete doctor with assigned patients. Please reassign patients first.'
      });
    }

    await Doctor.findByIdAndUpdate(id, { isActive: false, isDeleted: true, archivedAt: new Date() });
    // Cascade soft delete to related appointments and medical records
    try {
      const { cascadeSoftDeleteForDoctor } = require('../utils/cascade');
      await cascadeSoftDeleteForDoctor(id);
    } catch (e) {
      console.error('Cascade soft delete failed for doctor:', e.message);
    }

    res.status(200).json({
      success: true,
      message: 'Doctor deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting doctor',
      error: error.message
    });
  }
};

// Get assigned patients for a doctor
const getAssignedPatients = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const doctor = await Doctor.findById(id)
      .populate({
        path: 'assignedPatients',
        options: {
          limit: limit * 1,
          skip: (page - 1) * limit,
          sort: { createdAt: -1 }
        }
      });

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    const total = doctor.assignedPatients.length;

    res.status(200).json({
      success: true,
      data: doctor.assignedPatients,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalPatients: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching assigned patients',
      error: error.message
    });
  }
};

// Assign patient to doctor
const assignPatient = async (req, res) => {
  try {
    const { id } = req.params;
    const { patientId } = req.body;

    if (!patientId) {
      return res.status(400).json({
        success: false,
        message: 'Patient ID is required'
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Check if patient is already assigned to this doctor
    if (doctor.assignedPatients.includes(patientId)) {
      return res.status(400).json({
        success: false,
        message: 'Patient is already assigned to this doctor'
      });
    }

    // Assign patient to doctor
    await doctor.assignPatient(patientId);

    // Update patient's assigned doctor
    patient.assignedDoctorId = id;
    await patient.save();

    // Populate the updated doctor
    await doctor.populate('assignedPatients', 'name age gender medicalRecordNumber');

    res.status(200).json({
      success: true,
      message: 'Patient assigned successfully',
      data: doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error assigning patient',
      error: error.message
    });
  }
};

// Remove patient assignment
const removePatientAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const { patientId } = req.body;

    if (!patientId) {
      return res.status(400).json({
        success: false,
        message: 'Patient ID is required'
      });
    }

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    const patient = await Patient.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: 'Patient not found'
      });
    }

    // Remove patient assignment from doctor
    await doctor.removePatientAssignment(patientId);

    // Remove doctor assignment from patient
    patient.assignedDoctorId = null;
    await patient.save();

    res.status(200).json({
      success: true,
      message: 'Patient assignment removed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing patient assignment',
      error: error.message
    });
  }
};

// Get available slots for a doctor on a specific date
const getAvailableSlots = async (req, res) => {
  try {
    const { id } = req.params;
    const { date } = req.query;

    if (!date) {
      return res.status(400).json({
        success: false,
        message: 'Date parameter is required'
      });
    }

    const doctor = await Doctor.findById(id);
    const doctorExistsAndActive = !!doctor && doctor.isActive !== false;

    // Parse the date
    const selectedDate = new Date(date);
    selectedDate.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    // Find availability for the selected date (only if doctor exists)
    const availabilityForDate = doctorExistsAndActive ? doctor.availability.filter(avail => {
      const availDate = new Date(avail.date);
      availDate.setHours(0, 0, 0, 0);
      return availDate.getTime() === selectedDate.getTime();
    }) : [];

    // If no specific availability for this date, create default slots
    let slots = [];
    
    if (availabilityForDate.length > 0) {
      // Use the availability slots for this date
      slots = availabilityForDate.map(avail => ({
        startTime: avail.startTime,
        endTime: avail.endTime,
        isAvailable: avail.isAvailable,
        maxAppointments: avail.maxAppointments || 10
      }));
    } else {
      // Generate default time slots (9 AM to 5 PM, 30-minute intervals)
      const startHour = 9;
      const endHour = 17;
      for (let hour = startHour; hour < endHour; hour++) {
        slots.push({
          startTime: `${hour.toString().padStart(2, '0')}:00`,
          endTime: `${hour.toString().padStart(2, '0')}:30`,
          isAvailable: true,
          maxAppointments: 10
        });
        slots.push({
          startTime: `${hour.toString().padStart(2, '0')}:30`,
          endTime: `${(hour + 1).toString().padStart(2, '0')}:00`,
          isAvailable: true,
          maxAppointments: 10
        });
      }
    }

    // Count existing appointments for each slot
    const Appointment = require('../models/Appointment');
    const appointments = doctorExistsAndActive
      ? await Appointment.find({
          doctorId: id,
          appointmentDate: {
            $gte: selectedDate,
            $lte: endOfDay
          },
          status: { $in: ['scheduled', 'confirmed'] },
          isActive: true
        })
      : [];

    // Map appointments to time slots
    const appointmentsByTime = {};
    appointments.forEach(apt => {
      const time = apt.appointmentTime;
      if (!appointmentsByTime[time]) {
        appointmentsByTime[time] = 0;
      }
      appointmentsByTime[time]++;
    });

    // Add current appointment count to each slot
    const slotsWithCounts = slots.map(slot => ({
      startTime: slot.startTime,
      endTime: slot.endTime,
      isAvailable: slot.isAvailable,
      maxAppointments: slot.maxAppointments,
      currentAppointments: appointmentsByTime[slot.startTime] || 0
    }));

    res.status(200).json({
      success: true,
      data: slotsWithCounts
    });
  } catch (error) {
    console.error('Error fetching available slots:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching available slots',
      error: error.message
    });
  }
};

// Add availability
const addAvailability = async (req, res) => {
  try {
    const { id } = req.params;
    const availabilityData = req.body;

    const doctor = await Doctor.findById(id);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    await doctor.addAvailability(availabilityData);

    res.status(200).json({
      success: true,
      message: 'Availability added successfully',
      data: doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding availability',
      error: error.message
    });
  }
};

// Get doctors by specialization
const getDoctorsBySpecialization = async (req, res) => {
  try {
    const { specialization } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const doctors = await Doctor.findBySpecialization(specialization)
      .populate('assignedPatients', 'name age gender')
      .sort({ rating: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Doctor.countDocuments({ 
      specialization: new RegExp(specialization, 'i'), 
      isActive: true 
    });

    res.status(200).json({
      success: true,
      data: doctors,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalDoctors: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctors by specialization',
      error: error.message
    });
  }
};

module.exports = {
  getAllDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getAssignedPatients,
  assignPatient,
  removePatientAssignment,
  getAvailableSlots,
  addAvailability,
  getDoctorsBySpecialization
};
