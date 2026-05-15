const express = require('express');
const router = express.Router();
const { 
  getAllPatients, 
  getPatientById, 
  createPatient, 
  updatePatient, 
  deletePatient,
  addMedicalHistory,
  addAllergy,
  getPatientsByDoctor
} = require('../controllers/patientController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const auditLogger = require('../middleware/audit');

// All routes require authentication
router.use(authenticateToken, auditLogger);

// Patient CRUD routes
router.get('/', authorizeRoles('doctor', 'admin'), getAllPatients);
router.get('/doctor/:doctorId', authorizeRoles('doctor', 'admin'), getPatientsByDoctor);
router.get('/:id', authorizeRoles('doctor', 'admin'), getPatientById);
router.post('/', authorizeRoles('doctor', 'admin'), createPatient);
router.put('/:id', authorizeRoles('doctor', 'admin'), updatePatient);
router.delete('/:id', authorizeRoles('admin'), deletePatient);

// Admin archived patients management
router.get('/archived/list', authorizeRoles('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const query = { isDeleted: true };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { 'contactInfo.email': { $regex: search, $options: 'i' } }
      ];
    }
    const Patient = require('../models/Patient');
    const data = await Patient.find(query).sort({ archivedAt: -1 }).limit(limit * 1).skip((page - 1) * limit);
    const total = await Patient.countDocuments(query);
    res.status(200).json({ success: true, data, pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / limit), totalPatients: total } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error fetching archived patients', error: e.message });
  }
});

router.post('/:id/restore', authorizeRoles('admin'), async (req, res) => {
  try {
    const Patient = require('../models/Patient');
    const patient = await Patient.findByIdAndUpdate(req.params.id, { isDeleted: false, isActive: true, archivedAt: null }, { new: true });
    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
    res.status(200).json({ success: true, message: 'Patient restored', data: patient });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error restoring patient', error: e.message });
  }
});

// Medical history and allergies
router.post('/:id/medical-history', authorizeRoles('doctor', 'admin'), addMedicalHistory);
router.post('/:id/allergies', authorizeRoles('doctor', 'admin'), addAllergy);

module.exports = router;
