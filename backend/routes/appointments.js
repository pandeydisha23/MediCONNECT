const express = require('express');
const router = express.Router();
const { 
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
} = require('../controllers/appointmentController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const auditLogger = require('../middleware/audit');
const cache = require('../utils/cache');

// All routes require authentication
router.use(authenticateToken, auditLogger);

// Invalidate appointment stats cache on write operations
router.use((req, res, next) => {
  res.on('finish', () => {
    if (req.method !== 'GET' && res.statusCode < 500) {
      try { cache.del('dashboard:appointmentStats'); } catch (e) {}
    }
  });
  next();
});

// Appointment CRUD routes
router.get('/', authorizeRoles('admin'), getAllAppointments); // Admin only
router.get('/stats', authorizeRoles('admin'), getAppointmentStats); // Admin only
router.get('/upcoming/:userId/:userType', getUpcomingAppointments); // Patient/Doctor
router.get('/:id', getAppointmentById); // Patient/Doctor (own appointments)
router.post('/', createAppointment); // Patient/Doctor
router.put('/:id', updateAppointment); // Patient/Doctor (own appointments)
router.delete('/:id', authorizeRoles('admin'), deleteAppointment); // Admin only

// Appointment management routes
router.post('/:id/cancel', cancelAppointment); // Patient/Doctor
router.post('/:id/reschedule', rescheduleAppointment); // Patient/Doctor
router.post('/:id/complete', authorizeRoles('doctor'), completeAppointment); // Doctor only

// Admin archived appointments
router.get('/archived/list', authorizeRoles('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, doctorId, patientId } = req.query;
    const Appointment = require('../models/Appointment');
    const query = { isDeleted: true };
    if (doctorId) query.doctorId = doctorId;
    if (patientId) query.patientId = patientId;
    const data = await Appointment.find(query).sort({ archivedAt: -1 }).limit(limit * 1).skip((page - 1) * limit);
    const total = await Appointment.countDocuments(query);
    res.status(200).json({ success: true, data, pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / limit), totalAppointments: total } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error fetching archived appointments', error: e.message });
  }
});

router.post('/:id/restore', authorizeRoles('admin'), async (req, res) => {
  try {
    const Appointment = require('../models/Appointment');
    const appt = await Appointment.findByIdAndUpdate(req.params.id, { isDeleted: false, isActive: true, archivedAt: null }, { new: true });
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
    res.status(200).json({ success: true, message: 'Appointment restored', data: appt });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error restoring appointment', error: e.message });
  }
});

// Patient and doctor specific appointments
router.get('/patient/:patientId', authorizeRoles('patient', 'doctor', 'admin'), getAppointmentsByPatient);
router.get('/doctor/:doctorId', authorizeRoles('doctor', 'admin'), getAppointmentsByDoctor);

module.exports = router;
