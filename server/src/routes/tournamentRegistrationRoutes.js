import express from 'express';
import {
  registerTeamForTournament,
  registerSoloForTournament,
  approveTeamRegistration,
  rejectTeamRegistration,
  withdrawTeamFromTournament,
  withdrawSoloFromTournament,
  getTournamentRegistrations,
  getMyRegistrationStatus,
} from '../controllers/tournamentRegistrationController.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// All routes are protected
router.use(requireAuth);

// Registration routes
router.post('/:id/register-team', registerTeamForTournament);
router.post('/:id/register-solo', registerSoloForTournament);

// Registration management routes (for organizers)
router.put('/:tournamentId/approve-team/:teamId', approveTeamRegistration);
router.put('/:tournamentId/reject-team/:teamId', rejectTeamRegistration);

// Withdrawal routes
router.delete(
  '/:tournamentId/withdraw-team/:teamId',
  withdrawTeamFromTournament
);
router.delete('/:id/withdraw-solo', withdrawSoloFromTournament);

// Get registrations
router.get('/:id/registrations', getTournamentRegistrations);
router.get('/:id/my-registration', getMyRegistrationStatus);

export default router;
