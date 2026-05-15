const express = require('express');
const router = express.Router();
const { 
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
} = require('../controllers/doctorController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const auditLogger = require('../middleware/audit');

// All routes require authentication
router.use(authenticateToken, auditLogger);

// Doctor CRUD routes
router.get('/', getAllDoctors); // Public for patients to view doctors
router.get('/specialization/:specialization', getDoctorsBySpecialization); // Public for patients

// Specific routes must come before parameterized routes
// Availability management - must be before /:id route
router.get('/:id/availability', getAvailableSlots); // Public - patients need to see availability
router.post('/:id/availability', authorizeRoles('doctor', 'admin'), addAvailability);

// Patient assignment routes - must be before /:id route
router.get('/:id/patients', authorizeRoles('doctor', 'admin'), getAssignedPatients);
router.post('/:id/assign-patient', authorizeRoles('admin'), assignPatient);
router.post('/:id/remove-patient', authorizeRoles('admin'), removePatientAssignment);

// General doctor routes - these must come after specific routes
router.get('/:id', getDoctorById); // Public for patients
router.post('/', authorizeRoles('admin'), createDoctor); // Admin only
router.put('/:id', authorizeRoles('admin', 'doctor'), updateDoctor); // Admin and doctor (own profile)
router.delete('/:id', authorizeRoles('admin'), deleteDoctor); // Admin only

// Admin archived doctors
router.get('/archived/list', authorizeRoles('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const Doctor = require('../models/Doctor');
    const query = { isDeleted: true };
    if (search) query['name'] = { $regex: search, $options: 'i' };
    const data = await Doctor.find(query).sort({ archivedAt: -1 }).limit(limit * 1).skip((page - 1) * limit);
    const total = await Doctor.countDocuments(query);
    res.status(200).json({ success: true, data, pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / limit), totalDoctors: total } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error fetching archived doctors', error: e.message });
  }
});

router.post('/:id/restore', authorizeRoles('admin'), async (req, res) => {
  try {
    const Doctor = require('../models/Doctor');
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, { isDeleted: false, isActive: true, archivedAt: null }, { new: true });
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    res.status(200).json({ success: true, message: 'Doctor restored', data: doctor });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error restoring doctor', error: e.message });
  }
});

module.exports = router;
