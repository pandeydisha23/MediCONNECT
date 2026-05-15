const AuditLog = require('../models/AuditLog');

// GET /audit-logs?userId=&role=&resource=&action=&method=&path=&from=&to=&page=&limit=
const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20, userId, role, resource, action, method, path, from, to, success } = req.query;
    const query = {};
    if (userId) query.userId = userId;
    if (role) query.userRole = role;
    if (resource) query.resource = resource;
    if (action) query.action = action;
    if (method) query.method = method;
    if (typeof success !== 'undefined') query.success = success === 'true';
    if (path) query.path = { $regex: path, $options: 'i' };
    if (from || to) {
      query.timestamp = {};
      if (from) query.timestamp.$gte = new Date(from);
      if (to) query.timestamp.$lte = new Date(to);
    }

    const logs = await AuditLog.find(query)
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await AuditLog.countDocuments(query);

    res.status(200).json({
      success: true,
      data: logs,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalLogs: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching audit logs',
      error: error.message
    });
  }
};

module.exports = { getAuditLogs };




