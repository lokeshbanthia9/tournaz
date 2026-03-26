import logger from '../utils/logger.js';
import User from '../models/user.js';
import mongoose from 'mongoose';

// Get all users with filters (Admin
export const getAllUsers = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.primaryRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can access this endpoint',
      });
    }

    const {
      role,
      department,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = {};

    // Filter by role
    if (
      role &&
      ['student', 'team_captain', 'organizer', 'faculty', 'admin'].includes(
        role
      )
    ) {
      query.primaryRole = role;
    }

    // Filter by department
    if (department && department !== 'All') {
      query.department = department;
    }

    // Search by name, collegeId, or email
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { collegeId: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

    // Get users (exclude sensitive data)
    const users = await User.find(query)
      .select('-password -emailVerificationToken -passwordResetToken -notes')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    logger.error('Get All Users Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching users',
    });
  }
};

// Get user by ID (Admin only)
export const getUserById = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.primaryRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can access this endpoint',
      });
    }

    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    const user = await User.findById(id).select(
      '-password -emailVerificationToken -passwordResetToken'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    logger.error('Get User By ID Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user',
    });
  }
};

// Update user role (Admin only)
export const updateUserRole = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.primaryRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can update user roles',
      });
    }

    const { id } = req.params;
    const { primaryRole, secondaryRoles = [] } = req.body;

    // Validate user ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    // Validate primary role
    const validRoles = [
      'student',
      'team_captain',
      'organizer',
      'faculty',
      'admin',
    ];
    if (!validRoles.includes(primaryRole)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid primary role',
      });
    }

    // Validate secondary roles
    const validSecondaryRoles = [
      'team_captain',
      'score_reporter',
      'co_organizer',
    ];
    const invalidSecondary = secondaryRoles.filter(
      role => !validSecondaryRoles.includes(role)
    );
    if (invalidSecondary.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid secondary roles: ${invalidSecondary.join(', ')}`,
      });
    }

    // Prevent self-demotion
    if (id === req.user.id && primaryRole !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'Cannot remove your own admin privileges',
      });
    }

    // Get current user data for logging
    const currentUser = await User.findById(id);
    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Prepare update data
    const updateData = {
      primaryRole,
      secondaryRoles: [...new Set(secondaryRoles)], // Remove duplicates
    };

    // If promoting to organizer, mark as verified
    if (primaryRole === 'organizer') {
      updateData.isVerifiedOrganizer = true;
      updateData.approvedBy = req.user.id;
    }

    // If demoting from organizer, unverify
    if (
      currentUser.primaryRole === 'organizer' &&
      primaryRole !== 'organizer'
    ) {
      updateData.isVerifiedOrganizer = false;
      updateData.approvedBy = null;
    }

    // Update user
    const user = await User.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).select('-password -emailVerificationToken -passwordResetToken');

    // TODO: Add to roleChangeHistory array (need to update User model)

    res.status(200).json({
      success: true,
      message: 'User role updated successfully',
      data: user,
    });
  } catch (error) {
    logger.error('Update User Role Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating user role',
    });
  }
};

// Get system statistics (Admin only)
export const getSystemStatistics = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.primaryRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can view system statistics',
      });
    }

    // Get role statistics
    const roleStats = await User.aggregate([
      {
        $group: {
          _id: '$primaryRole',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get department statistics
    const departmentStats = await User.aggregate([
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { count: -1 },
      },
    ]);

    // Get year of study statistics
    const yearStats = await User.aggregate([
      {
        $group: {
          _id: '$graduationYear',
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Get total counts
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ isActive: true });
    const verifiedOrganizers = await User.countDocuments({
      primaryRole: 'organizer',
      isVerifiedOrganizer: true,
    });

    res.status(200).json({
      success: true,
      data: {
        totals: {
          users: totalUsers,
          activeUsers,
          verifiedOrganizers,
        },
        roleDistribution: roleStats,
        departmentDistribution: departmentStats,
        yearDistribution: yearStats,
        lastUpdated: new Date(),
      },
    });
  } catch (error) {
    logger.error('Get System Statistics Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching statistics',
    });
  }
};

// Search users by collegeId or email (Admin only)
export const searchUsers = async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.primaryRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admin can search users',
      });
    }

    const { query } = req.query;

    if (!query || query.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters',
      });
    }

    const users = await User.find({
      $or: [
        { collegeId: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { fullName: { $regex: query, $options: 'i' } },
      ],
    })
      .select('collegeId fullName email department primaryRole isActive')
      .limit(10);

    res.status(200).json({
      success: true,
      data: users,
      count: users.length,
    });
  } catch (error) {
    logger.error('Search Users Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error searching users',
    });
  }
};

export const bulkAddTeams = async (req, res) => {
  try {
    if (req.user.primaryRole !== 'admin') {
      return res.status(403).json({ success: false, error: 'Admin only' });
    }

    const { teamNames } = req.body;
    if (!Array.isArray(teamNames) || teamNames.length === 0) {
      return res.status(400).json({ success: false, error: 'teamNames array is required' });
    }

    const Tournament = (await import('../models/tournament.js')).default;
    const Team = (await import('../models/team.js')).default;

    const tournament = await Tournament.findById(req.params.id);
    if (!tournament) {
      return res.status(404).json({ success: false, error: 'Tournament not found' });
    }

    const added = [];
    const skipped = [];
    const errors = [];

    for (const raw of teamNames) {
      const name = raw.trim();
      if (!name) continue;

      try {
        let team = await Team.findOne({ name });
        if (!team) {
          team = new Team({
            name,
            teamType: 'bulk',
            tournament: tournament._id,
            status: 'active',
            settings: { public: false, joinRequest: false },
            players: [],
          });
          await team.save();
        }

        const alreadyIn = tournament.registeredTeams.some(
          t => t.team.toString() === team._id.toString()
        );
        if (alreadyIn) { skipped.push(name); continue; }

        tournament.registeredTeams.push({
          team: team._id,
          captain: req.user.userId,
          status: 'approved',
          registeredAt: new Date(),
        });
        added.push(name);
      } catch (err) {
        errors.push({ name, error: err.message });
      }
    }

    await tournament.save();

    res.json({
      success: true,
      message: `Added ${added.length} team(s)`,
      data: { added, skipped, errors },
    });
  } catch (error) {
    logger.error('Bulk add teams error:', error);
    res.status(500).json({ success: false, error: 'Failed to bulk add teams' });
  }
};
