const express = require('express');
const router = express.Router();
const { 
  getAllUsers, 
  getUserById, 
  updateUser, 
  deactivateUser, 
  activateUser,
  deleteUser,
  getUserStats
} = require('../controllers/userController');
const { authenticateToken, authorizeRoles, authorizeSelfOrAdmin } = require('../middleware/auth');
const auditLogger = require('../middleware/audit');

// All routes require authentication
router.use(authenticateToken, auditLogger);

// User management routes (admin only)
router.get('/', authorizeRoles('admin'), getAllUsers);
router.get('/stats', authorizeRoles('admin'), getUserStats);
router.get('/:id', authorizeSelfOrAdmin, getUserById);
router.put('/:id', authorizeRoles('admin'), updateUser);
router.patch('/:id/deactivate', authorizeRoles('admin'), deactivateUser);
router.patch('/:id/activate', authorizeRoles('admin'), activateUser);
router.delete('/:id', authorizeRoles('admin'), deleteUser);

module.exports = router;
