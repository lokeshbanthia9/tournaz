import express from 'express';
import { requireAuth } from '../middlewares/authMiddleware.js';
import {
  createTeam,
  getTeam,
  updateTeam,
  disbandTeam,
  getMyTeams,
  getCaptainTeams,
  searchTeams,
  getTeamsByTournament,
  transferCaptaincy,
  leaveTeam,
  removePlayer,
  invitePlayer,
  respondToInvitation,
  getMyInvitations,
  requestToJoin,
  respondToJoinRequest,
  getJoinRequests,
} from '../controllers/teamController.js';

const router = express.Router();

router.use(requireAuth);

// Static named routes first
router.get('/my-teams', getMyTeams);
router.get('/my-invitations', getMyInvitations);
router.get('/captain-teams', getCaptainTeams);
router.get('/search', searchTeams);
router.get('/tournament/:tournamentId', getTeamsByTournament);

// Team CRUD
router.post('/', createTeam);
router.get('/:id', getTeam);
router.put('/:id', updateTeam);
router.delete('/:id', disbandTeam);

// Member management
router.put('/:id/transfer-captain', transferCaptaincy);
router.post('/:id/leave', leaveTeam);
router.delete('/:id/players/:playerId', removePlayer);

// Invitation system
router.post('/:id/invite', invitePlayer);
router.put('/:id/invitation', respondToInvitation);

// Join request system
router.post('/:id/join-request', requestToJoin);
router.get('/:id/join-requests', getJoinRequests);
router.put('/:id/join-requests/:requestId', respondToJoinRequest);

export default router;
