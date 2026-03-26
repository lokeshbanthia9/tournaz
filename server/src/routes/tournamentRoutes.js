import express from 'express';
import {
  approveTournament,
  createTournament,
  deleteTournament,
  getPendingApprovals,
  getTournament,
  getTournaments,
  getPublicStats,
  getMockDEDynamic,
  getMockSEDynamic,
  rejectTournament,
  submitForApproval,
  updateTournament,
  generateBracket,
  reportMatchResult,
  updateSeeds,
  startBracket,
  resetBracket,
} from '../controllers/tournamentController.js';
import { simulateTournament } from '../controllers/simulationController.js';
import { optionalAuth, requireAuth } from '../middlewares/authMiddleware.js';
import {
  canApproveTournament,
  canManageTournament,
  requireFaculty,
  requireOrganizer,
} from '../middlewares/roleMiddleware.js';

const router = express.Router();

// Public platform stats
router.get('/public-stats', getPublicStats);
router.get('/mock/de', getMockDEDynamic);
router.get('/mock/se', getMockSEDynamic);
// Public list — optionalAuth so role-based filters work when logged in
router.get('/', optionalAuth, getTournaments);

// Static named routes MUST come before /:id — Express matches in order
router.get('/pending/approvals', requireAuth, requireFaculty, getPendingApprovals);
router.get('/organizer/my-tournaments', requireAuth, requireOrganizer, async (req, res) => {
  try {
    const Tournament = (await import('../models/tournament.js')).default;
    const tournaments = await Tournament.findByOrganizer(req.user.userId)
      .populate('organizer', 'fullName email')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: { tournaments } });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to fetch your tournaments' });
  }
});

// Simulation — no auth required, purely computational
router.post('/sim', simulateTournament);

// Public single tournament — after named routes so they aren't captured as :id
router.get('/:id', getTournament);

// All routes below require authentication
router.use(requireAuth);

router.post('/', requireOrganizer, createTournament);
router.put('/:id', canManageTournament, updateTournament);
router.delete('/:id', canManageTournament, deleteTournament);
router.post('/:id/submit', canManageTournament, submitForApproval);
router.post('/:id/generate-bracket', canManageTournament, generateBracket);
router.put('/:id/seeds', requireAuth, updateSeeds);
router.post('/:id/start', requireAuth, startBracket);
router.post('/:id/reset-bracket', requireAuth, requireFaculty, resetBracket);
router.post('/:id/matches/:matchId/result', canManageTournament, reportMatchResult);
router.post('/:id/approve', canApproveTournament, approveTournament);
router.post('/:id/reject', canApproveTournament, rejectTournament);

export default router;
