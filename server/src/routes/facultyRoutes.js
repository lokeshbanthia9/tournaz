import express from 'express';
import {
  getOrganizerApplications,
  verifyOrganizer,
  getFacultyDashboard,
} from '../controllers/facultyController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All faculty routes require authentication
router.use(requireAuth);

// Organizer Management
router.get('/organizer-applications', getOrganizerApplications);
router.put('/users/:id/verify-organizer', verifyOrganizer);

// Dashboard
router.get('/dashboard', getFacultyDashboard);

export default router;
