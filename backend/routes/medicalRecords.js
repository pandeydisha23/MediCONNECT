const express = require('express');
const router = express.Router();
const { 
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
} = require('../controllers/medicalRecordController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const auditLogger = require('../middleware/audit');
const { checkMedicalRecordAccess } = require('../middleware/medicalRecordAccess');

// All routes require authentication
router.use(authenticateToken, auditLogger);

// Medical record CRUD routes
router.get('/', authorizeRoles('admin'), getAllMedicalRecords); // Admin only
router.get('/stats/:patientId', checkMedicalRecordAccess, getMedicalRecordStats); // Patient/Doctor (own records)
router.get('/:id', checkMedicalRecordAccess, getMedicalRecordById); // Patient/Doctor (own records)
router.post('/', authorizeRoles('doctor'), createMedicalRecord); // Doctor only
router.put('/:id', checkMedicalRecordAccess, authorizeRoles('doctor'), updateMedicalRecord); // Doctor only
router.delete('/:id', authorizeRoles('admin'), deleteMedicalRecord); // Admin only

// Patient and doctor specific records
router.get('/patient/:patientId', checkMedicalRecordAccess, getMedicalRecordsByPatient); // Patient/Doctor
router.get('/doctor/:doctorId', authorizeRoles('doctor', 'admin'), getMedicalRecordsByDoctor); // Doctor/Admin

// Document management
router.post('/:id/documents', checkMedicalRecordAccess, authorizeRoles('doctor'), addDocument); // Doctor only
router.delete('/:id/documents/:documentId', checkMedicalRecordAccess, authorizeRoles('doctor'), removeDocument); // Doctor only

// Vital signs management
router.put('/:id/vital-signs', checkMedicalRecordAccess, authorizeRoles('doctor'), updateVitalSigns); // Doctor only

// Admin archived medical records
router.get('/archived/list', authorizeRoles('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10, doctorId, patientId } = req.query;
    const MedicalRecord = require('../models/MedicalRecord');
    const query = { isDeleted: true };
    if (doctorId) query.doctorId = doctorId;
    if (patientId) query.patientId = patientId;
    const data = await MedicalRecord.find(query).sort({ archivedAt: -1 }).limit(limit * 1).skip((page - 1) * limit);
    const total = await MedicalRecord.countDocuments(query);
    res.status(200).json({ success: true, data, pagination: { currentPage: parseInt(page), totalPages: Math.ceil(total / limit), totalRecords: total } });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error fetching archived records', error: e.message });
  }
});

router.post('/:id/restore', authorizeRoles('admin'), async (req, res) => {
  try {
    const MedicalRecord = require('../models/MedicalRecord');
    const rec = await MedicalRecord.findByIdAndUpdate(req.params.id, { isDeleted: false, isActive: true, archivedAt: null }, { new: true });
    if (!rec) return res.status(404).json({ success: false, message: 'Medical record not found' });
    res.status(200).json({ success: true, message: 'Medical record restored', data: rec });
  } catch (e) {
    res.status(500).json({ success: false, message: 'Error restoring medical record', error: e.message });
  }
});

module.exports = router;
