const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');

// Get all appointments
const getAllAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, date, patientId, doctorId } = req.query;
    const query = { isActive: true };

    // Add filters
    if (status) query.status = status;
    if (patientId) query.patientId = patientId;
    if (doctorId) query.doctorId = doctorId;
    if (date) {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);
      query.appointmentDate = { $gte: startOfDay, $lte: endOfDay };
    }

    const appointments = await Appointment.find({ ...query, isDeleted: false })
      .populate('patientId', 'name age gender medicalRecordNumber contactInfo')
      .populate('doctorId', 'name specialization contactInfo')
      .sort({ appointmentDate: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Appointment.countDocuments({ ...query, isDeleted: false });

    res.status(200).json({
      success: true,
      data: appointments,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalAppointments: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching appointments',
      error: error.message
    });
  }
};

// Get appointment by ID
const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const appointment = await Appointment.findById(id)
      .populate('patientId', 'name age gender medicalRecordNumber contactInfo medicalHistory')
      .populate('doctorId', 'name specialization contactInfo qualifications');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.status(200).json({
      success: true,
      data: appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching appointment',
      error: error.message
    });
  }
};

// Create new appointment
const createAppointment = async (req, res) => {
  try {
    const {
      patientId,
      doctorId,
      appointmentDate,
      appointmentTime,
      duration,
      reason,
      notes
    } = req.body;

    // Validate required fields
    if (!patientId || !doctorId || !appointmentDate || !appointmentTime || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Patient ID, doctor ID, appointment date, time, and reason are required'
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

    // Check if appointment date is in the future
    const appointmentDateTime = new Date(appointmentDate);
    const [hours, minutes] = appointmentTime.split(':');
    appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Appointment must be scheduled for a future date and time'
      });
    }

    // Check for time conflicts (overlap-aware)
    const dayStart = new Date(appointmentDate); dayStart.setHours(0,0,0,0);
    const dayEnd = new Date(appointmentDate); dayEnd.setHours(23,59,59,999);
    const existing = await Appointment.find({
      $or: [
        { doctorId },
        { patientId }
      ],
      appointmentDate: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ['scheduled', 'confirmed'] },
      isActive: true
    }).select('appointmentTime duration');

    const toMin = t => {
      const [h,m] = String(t).split(':');
      return parseInt(h,10)*60 + parseInt(m,10);
    };
    const newStart = toMin(appointmentTime);
    const newEnd = newStart + (parseInt(duration || 30, 10));
    const overlaps = existing.some(a => {
      const s = toMin(a.appointmentTime);
      const e = s + (parseInt(a.duration || 30, 10));
      return newStart < e && newEnd > s;
    });
    if (overlaps) {
      return res.status(409).json({
        success: false,
        message: 'Selected time overlaps with an existing appointment (doctor or patient)'
      });
    }

    const appointment = new Appointment({
      patientId,
      doctorId,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      duration: duration || 30,
      reason,
      notes: notes || ''
    });

    await appointment.save();
    await appointment.populate('patientId', 'name age gender medicalRecordNumber');
    await appointment.populate('doctorId', 'name specialization');

    res.status(201).json({
      success: true,
      message: 'Appointment created successfully',
      data: appointment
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
      message: 'Error creating appointment',
      error: error.message
    });
  }
};

// Update appointment
const updateAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.createdAt;
    delete updateData.patientId; // Use separate endpoint for patient changes
    delete updateData.doctorId; // Use separate endpoint for doctor changes

    // If updating appointment date/time, validate future date
    if (updateData.appointmentDate || updateData.appointmentTime) {
      const appointment = await Appointment.findById(id);
      if (!appointment) {
        return res.status(404).json({
          success: false,
          message: 'Appointment not found'
        });
      }

      const newDate = updateData.appointmentDate || appointment.appointmentDate;
      const newTime = updateData.appointmentTime || appointment.appointmentTime;
      
      const appointmentDateTime = new Date(newDate);
      const [hours, minutes] = newTime.split(':');
      appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      if (appointmentDateTime <= new Date()) {
        return res.status(400).json({
          success: false,
          message: 'Appointment must be scheduled for a future date and time'
        });
      }
    }

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    )
    .populate('patientId', 'name age gender medicalRecordNumber')
    .populate('doctorId', 'name specialization');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment updated successfully',
      data: appointment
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
      message: 'Error updating appointment',
      error: error.message
    });
  }
};

// Delete appointment (soft delete)
const deleteAppointment = async (req, res) => {
  try {
    const { id } = req.params;

    const appointment = await Appointment.findByIdAndUpdate(
      id,
      { isActive: false, isDeleted: true, archivedAt: new Date() },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting appointment',
      error: error.message
    });
  }
};

// Cancel appointment
const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, cancelledBy } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: 'Cancellation reason is required'
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already cancelled'
      });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a completed appointment'
      });
    }

    await appointment.cancelAppointment(reason, cancelledBy || 'system');
    await appointment.populate('patientId', 'name age gender');
    await appointment.populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully',
      data: appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error cancelling appointment',
      error: error.message
    });
  }
};

// Reschedule appointment
const rescheduleAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { newDate, newTime, notes } = req.body;

    if (!newDate || !newTime) {
      return res.status(400).json({
        success: false,
        message: 'New date and time are required'
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot reschedule a cancelled appointment'
      });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot reschedule a completed appointment'
      });
    }

    // Validate new date is in the future
    const appointmentDateTime = new Date(newDate);
    const [hours, minutes] = newTime.split(':');
    appointmentDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

    if (appointmentDateTime <= new Date()) {
      return res.status(400).json({
        success: false,
        message: 'New appointment must be scheduled for a future date and time'
      });
    }

    // Check for time conflicts (overlap-aware)
    const dayStart = new Date(newDate); dayStart.setHours(0,0,0,0);
    const dayEnd = new Date(newDate); dayEnd.setHours(23,59,59,999);
    const existing = await Appointment.find({
      $or: [
        { doctorId: appointment.doctorId },
        { patientId: appointment.patientId }
      ],
      appointmentDate: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ['scheduled', 'confirmed'] },
      _id: { $ne: id },
      isActive: true
    }).select('appointmentTime duration');

    const toMin = t => { const [h,m] = String(t).split(':'); return parseInt(h,10)*60 + parseInt(m,10); };
    const newStart = toMin(newTime);
    const newEnd = newStart + (parseInt(appointment.duration || 30, 10));
    const overlaps = existing.some(a => {
      const s = toMin(a.appointmentTime);
      const e = s + (parseInt(a.duration || 30, 10));
      return newStart < e && newEnd > s;
    });
    if (overlaps) {
      return res.status(409).json({
        success: false,
        message: 'Selected time overlaps with an existing appointment (doctor or patient)'
      });
    }

    await appointment.rescheduleAppointment(newDate, newTime, notes);
    await appointment.populate('patientId', 'name age gender');
    await appointment.populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      message: 'Appointment rescheduled successfully',
      data: appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error rescheduling appointment',
      error: error.message
    });
  }
};

// Complete appointment
const completeAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { diagnosis, prescription, followUpDate } = req.body;

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Appointment is already completed'
      });
    }

    if (appointment.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot complete a cancelled appointment'
      });
    }

    await appointment.completeAppointment(diagnosis, prescription, followUpDate);
    await appointment.populate('patientId', 'name age gender');
    await appointment.populate('doctorId', 'name specialization');

    res.status(200).json({
      success: true,
      message: 'Appointment completed successfully',
      data: appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error completing appointment',
      error: error.message
    });
  }
};

// Get appointments by patient
const getAppointmentsByPatient = async (req, res) => {
  try {
    const { patientId } = req.params;
    const { page = 1, limit = 10, status, date } = req.query;

    const appointments = await Appointment.findByPatient(patientId, { status, date })
      .populate('doctorId', 'name specialization contactInfo')
      .sort({ appointmentDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Appointment.countDocuments({ 
      patientId, 
      isActive: true,
      ...(status && { status }),
      ...(date && {
        appointmentDate: {
          $gte: new Date(date).setHours(0, 0, 0, 0),
          $lte: new Date(date).setHours(23, 59, 59, 999)
        }
      })
    });

    res.status(200).json({
      success: true,
      data: appointments,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalAppointments: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching patient appointments',
      error: error.message
    });
  }
};

// Get appointments by doctor
const getAppointmentsByDoctor = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { page = 1, limit = 10, status, date } = req.query;

    const appointments = await Appointment.findByDoctor(doctorId, { status, date })
      .populate('patientId', 'name age gender medicalRecordNumber contactInfo')
      .sort({ appointmentDate: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Appointment.countDocuments({ 
      doctorId, 
      isActive: true,
      ...(status && { status }),
      ...(date && {
        appointmentDate: {
          $gte: new Date(date).setHours(0, 0, 0, 0),
          $lte: new Date(date).setHours(23, 59, 59, 999)
        }
      })
    });

    res.status(200).json({
      success: true,
      data: appointments,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalAppointments: total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor appointments',
      error: error.message
    });
  }
};

// Get upcoming appointments
const getUpcomingAppointments = async (req, res) => {
  try {
    const { userId, userType } = req.params;
    const { limit = 10 } = req.query;

    const appointments = await Appointment.findUpcoming(userId, userType, parseInt(limit));

    res.status(200).json({
      success: true,
      data: appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming appointments',
      error: error.message
    });
  }
};

// Get appointment statistics
const cache = require('../utils/cache');

const getAppointmentStats = async (req, res) => {
  try {
    const cacheKey = 'dashboard:appointmentStats';
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Get current month stats
    const totalAppointments = await Appointment.countDocuments({ isActive: true });
    const pendingAppointments = await Appointment.countDocuments({ 
      status: 'pending', 
      isActive: true 
    });
    const completedAppointments = await Appointment.countDocuments({ 
      status: 'completed', 
      isActive: true 
    });
    const cancelledAppointments = await Appointment.countDocuments({ 
      status: 'cancelled', 
      isActive: true 
    });
    
    // Get last month stats for comparison
    const lastMonthTotalAppointments = await Appointment.countDocuments({
      createdAt: { $lt: thisMonth },
      isActive: true
    });
    const lastMonthCompletedAppointments = await Appointment.countDocuments({
      status: 'completed',
      createdAt: { $lt: thisMonth },
      isActive: true
    });
    
    // Calculate percentage changes
    const calculatePercentageChange = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    const appointmentChange = calculatePercentageChange(totalAppointments, lastMonthTotalAppointments);
    const completedChange = calculatePercentageChange(completedAppointments, lastMonthCompletedAppointments);

    const response = {
      success: true,
      data: {
        totalAppointments,
        pendingAppointments,
        completedAppointments,
        cancelledAppointments,
        changes: {
          totalAppointments: appointmentChange,
          completedAppointments: completedChange
        },
        lastUpdated: now
      }
    };

    // cache for 60 seconds
    cache.set(cacheKey, response, 60 * 1000);
    res.status(200).json(response);
  } catch (error) {
    console.error('Error fetching appointment statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching appointment statistics',
      error: error.message
    });
  }
};

module.exports = {
  getAllAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  cancelAppointment,
  rescheduleAppointment,
  completeAppointment,
  getAppointmentsByPatient,
  getAppointmentsByDoctor,
  getUpcomingAppointments,
  getAppointmentStats
};
