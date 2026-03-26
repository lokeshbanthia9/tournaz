import logger from '../utils/logger.js';
import User from '../models/user.js';
import Tournament from '../models/tournament.js';
import { generateToken } from '../utils/jwt.js';
import mongoose from 'mongoose';

// Get pending organizer applications (Faculty only)
export const getOrganizerApplications = async (req, res) => {
  try {
    // Check if user is faculty
    if (req.user.primaryRole !== 'faculty') {
      return res.status(403).json({
        success: false,
        message: 'Only faculty can access this endpoint',
      });
    }

    const users = await User.find({
      'organizerApplication.status': 'pending',
      primaryRole: 'student', // Students who applied
    })
      .select('-password -emailVerificationToken -passwordResetToken -notes')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: users,
      count: users.length,
    });
  } catch (error) {
    logger.error('Get Organizer Applications Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching organizer applications',
    });
  }
};

// Verify organizer (Faculty only)
export const verifyOrganizer = async (req, res) => {
  try {
    logger.info('=== verifyOrganizer ===');
    logger.info('Faculty:', req.user?.email);
    logger.info('Target user ID:', req.params.id);
    logger.info('Action:', req.body.status);

    // Check if user is faculty
    if (req.user.primaryRole !== 'faculty') {
      return res.status(403).json({
        success: false,
        message: 'Only faculty can verify organizers',
      });
    }

    const { id } = req.params;
    const { status, feedback } = req.body; // status: 'approved' or 'rejected'

    // Validate inputs
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be "approved" or "rejected"',
      });
    }

    if (status === 'rejected' && (!feedback || feedback.trim().length < 10)) {
      return res.status(400).json({
        success: false,
        message: 'Rejection feedback must be at least 10 characters',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID',
      });
    }

    // Find user
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    logger.info('Found user:', user.email);
    logger.info('Current role:', user.primaryRole);
    logger.info('Application status:', user.organizerApplication?.status);

    //  FIX: Check if user has a PENDING application (not if they're already organizer)
    if (
      !user.organizerApplication ||
      user.organizerApplication.status !== 'pending'
    ) {
      return res.status(400).json({
        success: false,
        message: 'User does not have a pending organizer application',
      });
    }

    // Update user based on status
    if (status === 'approved') {
      // Student becomes organizer
      user.primaryRole = 'organizer'; // ✅ Change from student to organizer
      user.isVerifiedOrganizer = true;
      user.approvedBy = req.user.id;
      user.organizerApplication.status = 'approved';
      user.organizerApplication.reviewedBy = req.user.id;
      user.organizerApplication.reviewedAt = new Date();
      if (feedback) {
        user.organizerApplication.feedback = feedback;
      }
    } else {
      // Keep as student, reject application
      user.primaryRole = 'student'; // ✅ Stay as student (already is)
      user.isVerifiedOrganizer = false;
      user.organizerApplication.status = 'rejected';
      user.organizerApplication.reviewedBy = req.user.id;
      user.organizerApplication.reviewedAt = new Date();
      user.organizerApplication.feedback = feedback;
    }

    await user.save();

    const newToken = generateToken(user);

    logger.info('User updated successfully');
    logger.info('New role:', user.primaryRole);
    logger.info('New application status:', user.organizerApplication.status);

    const responseMessage =
      status === 'approved'
        ? 'Organizer application approved successfully'
        : 'Organizer application rejected';

    res.status(200).json({
      success: true,
      message: responseMessage,
      data: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        collegeId: user.collegeId,
        primaryRole: user.primaryRole,
        isVerifiedOrganizer: user.isVerifiedOrganizer,
        organizerApplication: user.organizerApplication,
        newToken: status === 'approved' ? newToken : undefined, // Send new token
      },
    });
  } catch (error) {
    logger.error('Verify Organizer Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error verifying organizer',
    });
  }
};

// Get faculty dashboard statistics
export const getFacultyDashboard = async (req, res) => {
  try {
    // Check if user is faculty
    if (req.user.primaryRole !== 'faculty') {
      return res.status(403).json({
        success: false,
        message: 'Only faculty can access this endpoint',
      });
    }

    // Get pending tournament approvals
    const pendingTournaments = await Tournament.countDocuments({
      status: 'pending_approval',
      requiresFacultyApproval: true,
    });

    // Get pending organizer applications
    const pendingOrganizers = await User.countDocuments({
      'organizerApplication.status': 'pending',
      primaryRole: 'student',
    });

    // Get department-specific tournaments
    const departmentTournaments = await Tournament.aggregate([
      {
        $match: {
          department: req.user.department,
          status: { $in: ['registration_open', 'ongoing'] },
        },
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Get recent approvals
    const recentApprovals = await Tournament.find({
      'approvalStatus.approvedBy': req.user.id,
    })
      .select('name game status approvalStatus.approvedAt')
      .sort({ 'approvalStatus.approvedAt': -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        counts: {
          pendingTournaments,
          pendingOrganizers,
        },
        departmentTournaments,
        recentApprovals,
      },
    });
  } catch (error) {
    logger.error('Get Faculty Dashboard Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching faculty dashboard',
    });
  }
};
