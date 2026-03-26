import express from 'express';
import {
  getCurrentUser,
  login,
  logout,
  refreshToken,
  register,
  adminRegister,
  adminLogin,
  updateProfile,
  changePassword,
} from '../controllers/authController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', register);       // role: "student" | "faculty"
router.post('/login', login);

// Admin-only routes
router.post('/admin/register', adminRegister);  // requires adminSecret in body
router.post('/admin/login', adminLogin);         // only admits admin accounts

// Protected routes
router.get('/me', requireAuth, getCurrentUser);
router.post('/logout', requireAuth, logout);
router.post('/refresh-token', requireAuth, refreshToken);
router.get('/check', requireAuth, (req, res) => {
  res.status(200).json({ success: true, message: 'Token is valid', user: req.user });
});
router.put('/profile', requireAuth, updateProfile);
router.put('/password', requireAuth, changePassword);

export default router;
