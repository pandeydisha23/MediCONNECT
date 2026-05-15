const express = require('express');
const router = express.Router();
const { getAuditLogs } = require('../controllers/auditController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

// Admin-only access to audit logs
router.use(authenticateToken, authorizeRoles('admin'));

router.get('/', getAuditLogs);

module.exports = router;




