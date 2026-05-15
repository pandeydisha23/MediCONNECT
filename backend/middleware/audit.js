const AuditLog = require('../models/AuditLog');

// Infer resource and action from the request
function inferResourceAndAction(req) {
  const path = req.path || '';
  const method = req.method;
  let resource = 'unknown';
  if (path.startsWith('/')) {
    const seg = path.split('/').filter(Boolean)[0];
    resource = seg || resource;
  }
  let action = 'read';
  if (method === 'POST') action = 'create';
  else if (method === 'PUT' || method === 'PATCH') action = 'update';
  else if (method === 'DELETE') action = 'delete';
  else if (method === 'GET') action = 'read';
  // Try to infer resourceId from common param names
  const params = req.params || {};
  const resourceId = params.id || params.patientId || params.doctorId || params.appointmentId || undefined;
  return { resource, action, resourceId };
}

// Middleware to log access attempts and CRUD operations
module.exports = function auditLogger(req, res, next) {
  const start = Date.now();
  const { resource, action, resourceId } = inferResourceAndAction(req);
  const userId = req.user?.id;
  const userRole = req.user?.role;

  // After response finished, persist log
  res.on('finish', async () => {
    try {
      const duration = Date.now() - start;
      await AuditLog.create({
        timestamp: new Date(),
        userId,
        userRole,
        method: req.method,
        path: req.originalUrl || req.url,
        resource,
        resourceId,
        action,
        statusCode: res.statusCode,
        success: res.statusCode < 400,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        meta: {
          durationMs: duration,
          params: req.params,
          query: req.query
        }
      });
    } catch (e) {
      // Do not block on audit errors
      console.error('Audit log error:', e.message);
    }
  });

  next();
};


