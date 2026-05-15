const User = require('../models/User');
const Patient = require('../models/Patient');
const Doctor = require('../models/Doctor');
const { logUserActivity } = require('../utils/activityLogger');
const cache = require('../utils/cache');

// Get all users (admin only)
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, role, search, status } = req.query;
    const query = {}; // Remove the isActive filter to show all users

    // Add role filter
    if (role) {
      query.role = role;
    }

    // Add status filter (active/inactive) if specified
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }
    // If no status filter, show all users (both active and inactive)

    // Add search functionality
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password -refreshTokens -emailVerificationToken -passwordResetToken')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalUsers: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching users',
      error: error.message
    });
  }
};

// Get user by ID
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id)
      .select('-password -refreshTokens -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user',
      error: error.message
    });
  }
};

// Update user (admin only)
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Remove fields that shouldn't be updated directly
    delete updateData.password;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    // If updating email, check for duplicates
    if (updateData.email) {
      const existingUser = await User.findOne({
        email: updateData.email.toLowerCase(),
        _id: { $ne: id }
      });
      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }
    }

    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password -refreshTokens -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

  // Invalidate user stats cache on updates
  try { require('../utils/cache').del('dashboard:userStats'); } catch (e) {}
  res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: user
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
      message: 'Error updating user',
      error: error.message
    });
  }
};

// Deactivate user (admin only)
const deactivateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    ).select('-password -refreshTokens -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Log the activity
    await logUserActivity('user_deactivation', req.user.id, user._id, user.role, {
      targetUserName: `${user.firstName} ${user.lastName}`,
      targetUserEmail: user.email
    });

  try { require('../utils/cache').del('dashboard:userStats'); } catch (e) {}
  res.status(200).json({
      success: true,
      message: 'User deactivated successfully',
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deactivating user',
      error: error.message
    });
  }
};

// Activate user (admin only)
const activateUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { isActive: true },
      { new: true }
    ).select('-password -refreshTokens -emailVerificationToken -passwordResetToken');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Log the activity
    await logUserActivity('user_activation', req.user.id, user._id, user.role, {
      targetUserName: `${user.firstName} ${user.lastName}`,
      targetUserEmail: user.email
    });

  try { require('../utils/cache').del('dashboard:userStats'); } catch (e) {}
  res.status(200).json({
      success: true,
      message: 'User activated successfully',
      data: user
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error activating user',
      error: error.message
    });
  }
};

// Delete user permanently (admin only)
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if user exists
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent admin from deleting themselves
    if (req.user.id === id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account'
      });
    }

    // Log the activity before deleting
    await logUserActivity('user_deletion', req.user.id, user._id, user.role, {
      targetUserName: `${user.firstName} ${user.lastName}`,
      targetUserEmail: user.email
    });

    // Delete the user permanently
    await User.findByIdAndDelete(id);

  try { require('../utils/cache').del('dashboard:userStats'); } catch (e) {}
  res.status(200).json({
      success: true,
      message: 'User deleted permanently'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting user',
      error: error.message
    });
  }
};

// Get user statistics
const getUserStats = async (req, res) => {
  try {
    const cacheKey = 'dashboard:userStats';
    const cached = cache.get(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Get current month stats
    const currentStats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          activeCount: {
            $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
          }
        }
      }
    ]);

    // Get last month stats for comparison
    const lastMonthStats = await User.aggregate([
      {
        $match: {
          createdAt: { $lt: thisMonth }
        }
      },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    // Calculate totals - Use actual Patient and Doctor collections for accurate counts
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    
    // Count from actual Doctor and Patient collections (not User collection)
    const totalDoctors = await Doctor.countDocuments({ isDeleted: false });
    const totalPatients = await Patient.countDocuments({ isDeleted: false });
    
    // Calculate last month totals for percentage changes
    const lastMonthTotalUsers = await User.countDocuments({
      createdAt: { $lt: thisMonth }
    });
    
    // Count doctors and patients created before this month
    const lastMonthTotalDoctors = await Doctor.countDocuments({
      isDeleted: false,
      createdAt: { $lt: thisMonth }
    });
    const lastMonthTotalPatients = await Patient.countDocuments({
      isDeleted: false,
      createdAt: { $lt: thisMonth }
    });

    // Calculate percentage changes
    const calculatePercentageChange = (current, previous) => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Math.round(((current - previous) / previous) * 100);
    };

    const userChange = calculatePercentageChange(totalUsers, lastMonthTotalUsers);
    const doctorChange = calculatePercentageChange(totalDoctors, lastMonthTotalDoctors);
    const patientChange = calculatePercentageChange(totalPatients, lastMonthTotalPatients);

    const responseData = {
      success: true,
      data: {
        totalUsers,
        totalDoctors,
        totalPatients,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        usersByRole: currentStats,
        changes: {
          totalUsers: userChange,
          totalDoctors: doctorChange,
          totalPatients: patientChange
        },
        lastUpdated: now
      }
    };

    // Cache for 60 seconds
    cache.set(cacheKey, responseData, 60 * 1000);
    res.status(200).json(responseData);
  } catch (error) {
    console.error('Error fetching user statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user statistics',
      error: error.message
    });
  }
};


module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  deactivateUser,
  activateUser,
  deleteUser,
  getUserStats
};
