import logger from '../utils/logger.js';
import User from '../models/user.js';
import { generateToken } from '../utils/jwt.js';

const COLLEGE_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@vitbhopal\.ac\.in$/;

const handleAuthError = (error, res, action) => {
  if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(err => err.message);
    return res.status(400).json({ success: false, error: 'Validation failed', details: errors });
  }
  if (error.code === 11000) {
    return res.status(400).json({ success: false, error: 'Email or College ID already registered' });
  }
  res.status(500).json({
    success: false,
    error: `${action} failed. Please try again.`,
    details: process.env.NODE_ENV === 'development' ? error.message : undefined,
  });
};

const buildUserResponse = (user) => ({
  _id: user._id,
  email: user.email,
  collegeId: user.collegeId,
  fullName: user.fullName,
  primaryRole: user.primaryRole,
  department: user.department,
  graduationYear: user.graduationYear,
  facultyDepartment: user.facultyDepartment,
  phoneNumber: user.phoneNumber,
  clubAssociation: user.clubAssociation,
  isAvailableForSoloMatch: user.isAvailableForSoloMatch,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
});

// Register a new user (student or faculty)
export const register = async (req, res) => {
  try {
    const { email, password, collegeId, fullName, department, graduationYear, role, facultyDepartment, phoneNumber } = req.body;

    // Only student and faculty allowed via this endpoint
    const allowedRoles = ['student', 'faculty'];
    const primaryRole = role && allowedRoles.includes(role) ? role : 'student';

    // Validate college email
    if (!email || !COLLEGE_EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'A valid VIT Bhopal college email (@vitbhopal.ac.in) is required',
      });
    }

    // graduationYear required for students
    if (primaryRole === 'student' && !graduationYear) {
      return res.status(400).json({ success: false, error: 'Graduation year is required for students' });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { collegeId }] });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'Email or College ID already registered' });
    }

    const user = new User({
      email,
      password,
      collegeId,
      fullName,
      department,
      graduationYear: primaryRole === 'student' ? graduationYear : undefined,
      facultyDepartment: primaryRole === 'faculty' ? (facultyDepartment || department) : undefined,
      phoneNumber,
      primaryRole,
      isEmailVerified: false,
    });

    await user.save();
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: `Registration successful as ${primaryRole}`,
      data: { user: buildUserResponse(user), token },
    });
  } catch (error) {
    handleAuthError(error, res, 'Registration');
  }
};

// Admin registration — requires ADMIN_SECRET in request body
export const adminRegister = async (req, res) => {
  try {
    const { email, password, collegeId, fullName, department, adminSecret } = req.body;

    if (!adminSecret || adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({ success: false, error: 'Invalid admin secret' });
    }

    if (!email || !COLLEGE_EMAIL_REGEX.test(email)) {
      return res.status(400).json({
        success: false,
        error: 'A valid VIT Bhopal college email (@vitbhopal.ac.in) is required',
      });
    }

    const existingUser = await User.findOne({ $or: [{ email }, { collegeId }] });
    if (existingUser) {
      return res.status(400).json({ success: false, error: 'Email or College ID already registered' });
    }

    const user = new User({
      email,
      password,
      collegeId,
      fullName,
      department,
      primaryRole: 'admin',
      isEmailVerified: true,
    });

    await user.save();
    const token = generateToken(user);

    res.status(201).json({
      success: true,
      message: 'Admin account created successfully',
      data: { user: buildUserResponse(user), token },
    });
  } catch (error) {
    handleAuthError(error, res, 'Admin registration');
  }
};

// Admin login — only allows admin role accounts
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user || user.primaryRole !== 'admin') {
      return res.status(401).json({ success: false, error: 'Invalid credentials or not an admin account' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, error: 'Account is deactivated' });
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ success: false, error: 'Invalid credentials or not an admin account' });
    }

    user.lastLogin = new Date();
    user.loginCount += 1;
    await user.save({ validateBeforeSave: false });

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: 'Admin login successful',
      data: {
        user: {
          ...buildUserResponse(user),
          secondaryRoles: user.secondaryRoles,
          lastLogin: user.lastLogin,
        },
        token,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Login failed. Please try again.' });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    // Check if account is active
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Account is deactivated. Please contact admin.',
      });
    }

    // Verify password
    const isPassowrdValid = await user.comparePassword(password);

    if (!isPassowrdValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    // Update last login
    user.lastLogin = new Date();
    user.loginCount += 1;
    await user.save({ validateBeforeSave: false });

    // Generate JWT token
    const token = generateToken(user);

    // Return user data
    const userResponse = {
      _id: user._id,
      email: user.email,
      collegeId: user.collegeId,
      fullName: user.fullName,
      primaryRole: user.primaryRole,
      secondaryRoles: user.secondaryRoles,
      department: user.department,
      graduationYear: user.graduationYear,
      isEmailVerified: user.isEmailVerified,
      profilePicture: user.profilePicture,
      phoneNumber: user.phoneNumber,
      clubAssociation: user.clubAssociation,
      isAvailableForSoloMatch: user.isAvailableForSoloMatch,
      teams: user.teams,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
    };

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: userResponse,
        token,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Login failed. Please try again.',
      details:
        process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get current user
export const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select(
      '-password -emailVerificationToken -passwordResetToken'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch user profile',
    });
  }
};

// Logout user
export const logout = (req, res) => {
  // Logout is handled client side
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

// Refresh JWT token (when user role changes)
export const refreshToken = async (req, res) => {
  try {
    logger.info('=== refreshToken ===');
    logger.info('Request user ID:', req.user.userId);

    // Find current user from database
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Generate new token with current user data
    const newToken = generateToken(user);

    logger.info('✅ New token generated for:', user.email);
    logger.info('New role:', user.primaryRole);

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token: newToken,
        user: {
          _id: user._id,
          email: user.email,
          primaryRole: user.primaryRole,
          secondaryRoles: user.secondaryRoles,
          collegeId: user.collegeId,
          fullName: user.fullName,
          department: user.department,
          graduationYear: user.graduationYear,
          isEmailVerified: user.isEmailVerified,
          isVerifiedOrganizer: user.isVerifiedOrganizer,
          organizerApplication: user.organizerApplication,
        },
      },
    });
  } catch (error) {
    logger.error('Refresh Token Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error refreshing token',
    });
  }
};

// Update user profile (mutable fields only)
export const updateProfile = async (req, res) => {
  try {
    const { fullName, phoneNumber, department, graduationYear, facultyDepartment, clubAssociation, isAvailableForSoloMatch } = req.body;

    const allowed = {};
    if (fullName !== undefined) allowed.fullName = fullName.trim();
    if (phoneNumber !== undefined) allowed.phoneNumber = phoneNumber;
    if (department !== undefined) allowed.department = department;
    if (graduationYear !== undefined) allowed.graduationYear = graduationYear;
    if (facultyDepartment !== undefined) allowed.facultyDepartment = facultyDepartment;
    if (clubAssociation !== undefined) allowed.clubAssociation = clubAssociation;
    if (isAvailableForSoloMatch !== undefined) allowed.isAvailableForSoloMatch = isAvailableForSoloMatch;

    if (Object.keys(allowed).length === 0) {
      return res.status(400).json({ success: false, error: 'No valid fields to update' });
    }

    const user = await User.findByIdAndUpdate(req.user.userId, allowed, {
      new: true,
      runValidators: true,
    }).select('-password -emailVerificationToken -passwordResetToken');

    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    res.json({ success: true, message: 'Profile updated successfully', data: { user } });
  } catch (error) {
    handleAuthError(error, res, 'Profile update');
  }
};

// Change password
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, error: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, error: 'New password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      return res.status(400).json({ success: false, error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    logger.error('Change Password Error:', error);
    res.status(500).json({ success: false, error: 'Failed to change password' });
  }
};
