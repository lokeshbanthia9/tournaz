import express from 'express';
import {
  applyForOrganizer,
  getMyApplications,
  cancelApplication,
} from '../controllers/userApplicationController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(requireAuth);

// Organizer Application
router.post('/apply-organizer', applyForOrganizer);
router.get('/my-applications', getMyApplications);
router.delete('/cancel-application', cancelApplication);

export default router;
