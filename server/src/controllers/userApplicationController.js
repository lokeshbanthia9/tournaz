import logger from '../utils/logger.js';
import User from '../models/user.js';

// Apply to become an organizer
export const applyForOrganizer = async (req, res) => {
  try {
    const { reason } = req.body;

    // Check if user exists
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    // Find user
    const user = await User.findById(req.user.userId);

    // Check if user exists
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if user is a student
    if (user.primaryRole !== 'student') {
      return res.status(400).json({
        success: false,
        message: 'Only students can apply to become organizers',
      });
    }

    // Validate reason
    if (!reason || reason.trim().length < 50) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a detailed reason (at least 50 characters)',
      });
    }

    // Check if already applied or is organizer
    if (user.primaryRole === 'organizer') {
      return res.status(400).json({
        success: false,
        message: 'You are already an organizer',
      });
    }

    if (
      user.organizerApplication &&
      user.organizerApplication.status === 'pending'
    ) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending application',
      });
    }

    // Update user to organizer role (pending verification)
    user.isVerifiedOrganizer = false;
    user.organizerApplication = {
      appliedAt: new Date(),
      status: 'pending',
      reason: reason.trim(),
    };

    await user.save();

    res.status(200).json({
      success: true,
      message:
        'Organizer application submitted successfully! It will be reviewed by faculty.',
      data: {
        application: user.organizerApplication,
        nextSteps:
          'Please wait for faculty review. You will be notified once a decision is made.',
      },
    });
  } catch (error) {
    logger.error('Apply For Organizer Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error submitting application',
    });
  }
};

// Get my application status
export const getMyApplications = async (req, res) => {
  try {
    // Check if user exists
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const user = await User.findById(req.user.userId).select(
      'primaryRole isVerifiedOrganizer organizerApplication'
    );

    // Check if user exists
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        currentRole: user.primaryRole,
        isVerifiedOrganizer: user.isVerifiedOrganizer,
        application: user.organizerApplication || null,
      },
    });
  } catch (error) {
    logger.error('Get My Applications Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching applications',
    });
  }
};

// Cancel organizer application
export const cancelApplication = async (req, res) => {
  try {
    // Check if user exists
    if (!req.user || !req.user.userId) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const user = await User.findById(req.user.userId);

    // Check if user exists
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if user has a pending application
    if (
      !user.organizerApplication ||
      user.organizerApplication.status !== 'pending'
    ) {
      return res.status(400).json({
        success: false,
        message: 'No pending application found',
      });
    }

    // Revert to student role
    user.primaryRole = 'student';
    user.isVerifiedOrganizer = false;
    user.organizerApplication.status = 'cancelled';
    user.organizerApplication.reviewedAt = new Date();
    user.organizerApplication.feedback = 'Application cancelled by user';

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Application cancelled successfully',
      data: {
        newRole: user.primaryRole,
        application: user.organizerApplication,
      },
    });
  } catch (error) {
    logger.error('Cancel Application Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error cancelling application',
    });
  }
};
