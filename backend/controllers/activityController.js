const Activity = require('../models/Activity');
const User = require('../models/User');
const { createActivity, logUserActivity } = require('../utils/activityLogger');

// Get recent activities
const getRecentActivities = async (req, res) => {
  try {
    const { limit = 10, type, userId, dateFrom, dateTo } = req.query;
    
    const filters = {};
    if (type) filters.type = type;
    if (userId) filters.userId = userId;
    if (dateFrom) filters.dateFrom = new Date(dateFrom);
    if (dateTo) filters.dateTo = new Date(dateTo);
    
    const activities = await Activity.getRecentActivities(parseInt(limit), filters);
    
    res.status(200).json({
      success: true,
      data: activities.map(activity => activity.formatForFrontend())
    });
  } catch (error) {
    console.error('Error fetching recent activities:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching recent activities',
      error: error.message
    });
  }
};

// Get all activities with pagination and comprehensive filtering
const getAllActivities = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      type, 
      userId, 
      dateFrom, 
      dateTo,
      month,
      year,
      includeDeleted = false
    } = req.query;
    
    const query = {};
    
    // Activity type filter
    if (type && type !== 'all') {
      query.type = type;
    }
    
    // User filter
    if (userId) {
      query.userId = userId;
    }
    
    // Date range filters
    if (dateFrom || dateTo || month || year) {
      query.createdAt = {};
      
      if (dateFrom) {
        query.createdAt.$gte = new Date(dateFrom);
      }
      
      if (dateTo) {
        query.createdAt.$lte = new Date(dateTo);
      }
      
      // Month filter (1-12)
      if (month) {
        const monthNum = parseInt(month);
        const yearNum = year ? parseInt(year) : new Date().getFullYear();
        query.createdAt.$gte = new Date(yearNum, monthNum - 1, 1);
        query.createdAt.$lte = new Date(yearNum, monthNum, 0, 23, 59, 59);
      }
      
      // Year filter only (if no month specified)
      if (year && !month) {
        const yearNum = parseInt(year);
        query.createdAt.$gte = new Date(yearNum, 0, 1);
        query.createdAt.$lte = new Date(yearNum, 11, 31, 23, 59, 59);
      }
    }
    
    // Include deleted activities filter
    if (!includeDeleted) {
      query.isActive = true;
    }
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [activities, totalCount] = await Promise.all([
      Activity.find(query)
        .populate('userId', 'firstName lastName email role')
        .populate('targetUserId', 'firstName lastName email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Activity.countDocuments(query)
    ]);
    
    res.status(200).json({
      success: true,
      data: activities.map(activity => activity.formatForFrontend()),
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalCount / parseInt(limit)),
        totalCount,
        hasNext: skip + activities.length < totalCount,
        hasPrev: parseInt(page) > 1
      },
      filters: {
        type,
        userId,
        dateFrom,
        dateTo,
        month,
        year,
        includeDeleted
      }
    });
  } catch (error) {
    console.error('Error fetching all activities:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching all activities',
      error: error.message
    });
  }
};

// Get activity statistics
const getActivityStats = async (req, res) => {
  try {
    const { period = '7d' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    switch (period) {
      case '24h':
        dateFilter = { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) };
        break;
      case '7d':
        dateFilter = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
        break;
      case '30d':
        dateFilter = { $gte: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000) };
        break;
      default:
        dateFilter = { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) };
    }
    
    const [
      totalActivities,
      userRegistrations,
      userDeletions,
      userActivations,
      userDeactivations,
      appointmentsScheduled,
      appointmentsCompleted,
      appointmentsCancelled
    ] = await Promise.all([
      Activity.countDocuments({ createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'user_registration', createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'user_deletion', createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'user_activation', createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'user_deactivation', createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'appointment_scheduled', createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'appointment_completed', createdAt: dateFilter, isActive: true }),
      Activity.countDocuments({ type: 'appointment_cancelled', createdAt: dateFilter, isActive: true })
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        totalActivities,
        userRegistrations,
        userDeletions,
        userActivations,
        userDeactivations,
        appointmentsScheduled,
        appointmentsCompleted,
        appointmentsCancelled,
        period
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching activity statistics',
      error: error.message
    });
  }
};

// Get activity filter options (months, years, types)
const getActivityFilterOptions = async (req, res) => {
  try {
    // Get all unique years and months from activities
    const dateAggregation = await Activity.aggregate([
      {
        $group: {
          _id: null,
          years: { $addToSet: { $year: '$createdAt' } },
          months: { $addToSet: { $month: '$createdAt' } }
        }
      }
    ]);
    
    // Get all unique activity types
    const typeAggregation = await Activity.aggregate([
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);
    
    // Get total counts for active and deleted activities
    const [activeCount, deletedCount] = await Promise.all([
      Activity.countDocuments({ isActive: true }),
      Activity.countDocuments({ isActive: false })
    ]);
    
    let years = dateAggregation[0]?.years?.sort((a, b) => b - a) || [];
    let months = dateAggregation[0]?.months?.sort((a, b) => a - b) || [];
    let activityTypes = typeAggregation.map(item => ({
      type: item._id,
      count: item.count,
      label: item._id.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    }));
    
    
    // Add month names
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    const monthsWithNames = months.map(monthNum => ({
      value: monthNum,
      name: monthNames[monthNum - 1],
      shortName: monthNames[monthNum - 1].substring(0, 3)
    }));
    
    res.status(200).json({
      success: true,
      data: {
        years,
        months: monthsWithNames,
        activityTypes,
        counts: {
          active: activeCount,
          deleted: deletedCount,
          total: activeCount + deletedCount
        }
      }
    });
  } catch (error) {
    console.error('Error fetching activity filter options:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching activity filter options',
      error: error.message
    });
  }
};

module.exports = {
  getRecentActivities,
  getAllActivities,
  getActivityStats,
  getActivityFilterOptions
};
