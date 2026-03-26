import logger from '../utils/logger.js';
import User from '../models/user.js';
import Team from '../models/team.js';

// Create a new team
export const createTeam = async (req, res) => {
  try {
    const { name, tag, game, description, settings } = req.body;

    if (!game || !game.trim()) {
      return res.status(400).json({ success: false, message: 'Game is required' });
    }

    const existingTeam = await Team.findOne({ name });
    if (existingTeam) {
      return res.status(400).json({ success: false, message: 'Team name already exists' });
    }

    const team = await Team.create({
      name,
      tag,
      game: game.trim(),
      description,
      captain: req.user.userId,
      settings,
      players: [{ user: req.user.userId, joinedAt: new Date(), isActive: true }],
    });

    await team.populate('captain', 'fullName email collegeId department');

    res.status(201).json({ success: true, data: { team } });
  } catch (error) {
    logger.error('Create Team Error:', error);
    res.status(500).json({ success: false, message: 'Server error creating team' });
  }
};

// Get team by ID
export const getTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('captain', 'fullName email collegeId department')
      .populate('players.user', 'fullName email collegeId department')
      .populate('tournaments.tournament', 'name game startDate status')
      .populate('joinRequests.user', 'fullName email collegeId department')
      .populate('invitations.user', 'fullName email collegeId department')
      .populate('invitations.invitedBy', 'fullName');

    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }

    const userId = req.user?.userId;
    const isMember = team.players.some(p => p.user?._id?.toString() === userId && p.isActive);
    const isCaptain = team.captain?._id?.toString() === userId;

    if (!team.settings.public && !isMember) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this team' });
    }

    // Non-members only see pending join requests and invitations relevant to them
    const sanitized = team.toObject();
    if (!isCaptain) {
      sanitized.joinRequests = team.joinRequests.filter(
        r => r.user?._id?.toString() === userId
      );
      sanitized.invitations = team.invitations.filter(
        i => i.user?._id?.toString() === userId
      );
    }

    res.status(200).json({ success: true, data: { team: sanitized } });
  } catch (error) {
    logger.error('Get Team Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching team' });
  }
};

// Update team
export const updateTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only team captain can update team details' });
    }

    const { name, tag, game, description, settings, status } = req.body;

    if (name && name !== team.name) {
      const existing = await Team.findOne({ name });
      if (existing) return res.status(400).json({ success: false, message: 'Team name already exists' });
      team.name = name;
    }
    if (tag !== undefined) team.tag = tag;
    if (game !== undefined) team.game = game;
    if (description !== undefined) team.description = description;
    if (settings !== undefined) team.settings = { ...team.settings, ...settings };
    if (status && ['active', 'inactive', 'disbanded'].includes(status)) team.status = status;

    await team.save();
    await team.populate('captain', 'fullName email collegeId department');

    res.status(200).json({ success: true, data: { team } });
  } catch (error) {
    logger.error('Update Team Error:', error);
    res.status(500).json({ success: false, message: 'Server error updating team' });
  }
};

// Get my teams (teams I am a member of)
export const getMyTeams = async (req, res) => {
  try {
    const teams = await Team.find({ 'players.user': req.user.userId, 'players.isActive': true })
      .populate('captain', 'fullName email collegeId department')
      .populate('players.user', 'fullName email collegeId department')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: teams, count: teams.length });
  } catch (error) {
    logger.error('Get My Teams Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching teams' });
  }
};

// Get teams where user is captain
export const getCaptainTeams = async (req, res) => {
  try {
    const teams = await Team.find({ captain: req.user.userId })
      .populate('captain', 'fullName email collegeId department')
      .populate('players.user', 'fullName email collegeId department')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: teams, count: teams.length });
  } catch (error) {
    logger.error('Get Captain Teams Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching captain teams' });
  }
};

// Search public teams
export const searchTeams = async (req, res) => {
  try {
    const { name, game, status, department } = req.query;
    const query = { 'settings.public': true };

    if (name) query.name = { $regex: name, $options: 'i' };
    if (game) query.game = { $regex: game, $options: 'i' };
    if (status) query.status = status;
    if (department && department !== 'All') query.department = department;

    const teams = await Team.find(query)
      .populate('captain', 'fullName email collegeId department')
      .populate('players.user', 'fullName email collegeId department')
      .sort({ createdAt: -1 })
      .limit(30);

    res.status(200).json({ success: true, data: teams, count: teams.length });
  } catch (error) {
    logger.error('Search Teams Error:', error);
    res.status(500).json({ success: false, message: 'Server error searching teams' });
  }
};

// Get teams by tournament
export const getTeamsByTournament = async (req, res) => {
  try {
    const teams = await Team.find({
      'tournaments.tournament': req.params.tournamentId,
      'tournaments.status': { $in: ['registered', 'approved'] },
    })
      .populate('captain', 'fullName email collegeId department')
      .populate('players.user', 'fullName email collegeId department')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: teams, count: teams.length });
  } catch (error) {
    logger.error('Get Teams by Tournament Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching tournament teams' });
  }
};

// Disband team
export const disbandTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only team captain can disband the team' });
    }

    const activeTournaments = team.tournaments.filter(
      t => t.status === 'registered' || t.status === 'approved'
    );
    if (activeTournaments.length > 0) {
      return res.status(400).json({ success: false, message: 'Cannot disband team while registered in active tournaments' });
    }

    team.status = 'disbanded';
    await team.save();

    res.status(200).json({ success: true, message: 'Team disbanded successfully' });
  } catch (error) {
    logger.error('Disband Team Error:', error);
    res.status(500).json({ success: false, message: 'Server error disbanding team' });
  }
};

// Transfer captaincy
export const transferCaptaincy = async (req, res) => {
  try {
    const { newCaptainId } = req.body;
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only current captain can transfer captaincy' });
    }
    if (!team.isPlayerInTeam(newCaptainId)) {
      return res.status(400).json({ success: false, message: 'New captain must be a member of the team' });
    }

    team.captain = newCaptainId;
    await team.save();
    await team.populate('captain', 'fullName email collegeId department');

    res.status(200).json({ success: true, data: { team }, message: 'Captaincy transferred successfully' });
  } catch (error) {
    logger.error('Transfer Captaincy Error:', error);
    res.status(500).json({ success: false, message: 'Server error transferring captaincy' });
  }
};

// Leave team (non-captain members only)
export const leaveTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isPlayerInTeam(req.user.userId)) {
      return res.status(400).json({ success: false, message: 'You are not a member of this team' });
    }
    if (team.isCaptain(req.user.userId)) {
      return res.status(400).json({ success: false, message: 'Captain cannot leave. Transfer captaincy first or disband the team.' });
    }

    team.removePlayer(req.user.userId);
    await team.save();

    res.status(200).json({ success: true, message: 'Successfully left the team' });
  } catch (error) {
    logger.error('Leave Team Error:', error);
    res.status(500).json({ success: false, message: 'Server error leaving team' });
  }
};

// Remove player from team (captain only)
export const removePlayer = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only team captain can remove players' });
    }
    if (req.params.playerId === team.captain.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot remove team captain' });
    }

    const removed = team.removePlayer(req.params.playerId);
    if (!removed) return res.status(404).json({ success: false, message: 'Player not found in team' });

    await team.save();
    await team.populate('players.user', 'fullName email collegeId department');

    res.status(200).json({ success: true, data: { team }, message: 'Player removed from team successfully' });
  } catch (error) {
    logger.error('Remove Player Error:', error);
    res.status(500).json({ success: false, message: 'Server error removing player' });
  }
};

// ============================================================
// INVITATION SYSTEM
// ============================================================

// Captain invites a player by college ID
export const invitePlayer = async (req, res) => {
  try {
    const { collegeId } = req.body;
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only captain can invite players' });
    }

    const user = await User.findOne({ collegeId });
    if (!user) return res.status(404).json({ success: false, message: 'User not found with this college ID' });

    if (team.isPlayerInTeam(user._id)) {
      return res.status(400).json({ success: false, message: 'User is already a team member' });
    }

    // Check if there's already a pending invitation
    const existing = team.invitations.find(
      i => i.user.toString() === user._id.toString() && i.status === 'pending'
    );
    if (existing) {
      return res.status(400).json({ success: false, message: 'An invitation is already pending for this user' });
    }

    team.invitations.push({
      user: user._id,
      invitedBy: req.user.userId,
      invitedAt: new Date(),
      status: 'pending',
    });

    await team.save();

    res.status(200).json({ success: true, message: `Invitation sent to ${user.fullName}` });
  } catch (error) {
    logger.error('Invite Player Error:', error);
    res.status(500).json({ success: false, message: 'Server error sending invitation' });
  }
};

// Student responds to an invitation (accept or decline)
export const respondToInvitation = async (req, res) => {
  try {
    const { action } = req.body; // 'accept' | 'decline'
    if (!['accept', 'decline'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be "accept" or "decline"' });
    }

    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    const invitation = team.invitations.find(
      i => i.user.toString() === req.user.userId && i.status === 'pending'
    );
    if (!invitation) {
      return res.status(404).json({ success: false, message: 'No pending invitation found' });
    }

    if (action === 'accept') {
      invitation.status = 'accepted';
      team.addPlayer(req.user.userId);
    } else {
      invitation.status = 'declined';
    }

    team.markModified('invitations');
    await team.save();

    res.status(200).json({
      success: true,
      message: action === 'accept' ? 'You joined the team!' : 'Invitation declined',
    });
  } catch (error) {
    logger.error('Respond To Invitation Error:', error);
    res.status(500).json({ success: false, message: 'Server error responding to invitation' });
  }
};

// Get all pending invitations for the current user (across all teams)
export const getMyInvitations = async (req, res) => {
  try {
    const teams = await Team.find({
      'invitations.user': req.user.userId,
      'invitations.status': 'pending',
    })
      .populate('captain', 'fullName email collegeId')
      .populate('invitations.invitedBy', 'fullName');

    // Return only the invitation info + team info
    const invitations = teams.map(team => {
      const inv = team.invitations.find(
        i => i.user.toString() === req.user.userId && i.status === 'pending'
      );
      return {
        teamId: team._id,
        teamName: team.name,
        teamTag: team.tag,
        game: team.game,
        captain: team.captain,
        invitedAt: inv?.invitedAt,
        invitedBy: inv?.invitedBy,
        playerCount: team.players.filter(p => p.isActive).length,
      };
    });

    res.status(200).json({ success: true, data: invitations });
  } catch (error) {
    logger.error('Get My Invitations Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching invitations' });
  }
};

// ============================================================
// JOIN REQUEST SYSTEM
// ============================================================

// Student requests to join a public team
export const requestToJoin = async (req, res) => {
  try {
    const { message } = req.body;
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    if (!team.settings.public) {
      return res.status(403).json({ success: false, message: 'This team is private' });
    }
    if (!team.settings.joinRequest) {
      return res.status(403).json({ success: false, message: 'This team is not accepting join requests' });
    }
    if (team.status !== 'active') {
      return res.status(400).json({ success: false, message: 'Team is not active' });
    }
    if (team.isPlayerInTeam(req.user.userId)) {
      return res.status(400).json({ success: false, message: 'You are already a member of this team' });
    }
    if (team.isCaptain(req.user.userId)) {
      return res.status(400).json({ success: false, message: 'You are the captain of this team' });
    }

    const existing = team.joinRequests.find(
      r => r.user.toString() === req.user.userId && r.status === 'pending'
    );
    if (existing) {
      return res.status(400).json({ success: false, message: 'You already have a pending join request' });
    }

    team.joinRequests.push({
      user: req.user.userId,
      requestedAt: new Date(),
      status: 'pending',
      message: message?.trim() || '',
    });

    await team.save();

    res.status(200).json({ success: true, message: 'Join request sent to captain' });
  } catch (error) {
    logger.error('Request To Join Error:', error);
    res.status(500).json({ success: false, message: 'Server error sending join request' });
  }
};

// Captain responds to a join request
export const respondToJoinRequest = async (req, res) => {
  try {
    const { action } = req.body; // 'approve' | 'reject'
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'action must be "approve" or "reject"' });
    }

    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only captain can manage join requests' });
    }

    const request = team.joinRequests.id(req.params.requestId);
    if (!request || request.status !== 'pending') {
      return res.status(404).json({ success: false, message: 'Join request not found or already resolved' });
    }

    if (action === 'approve') {
      request.status = 'approved';
      team.addPlayer(request.user);
    } else {
      request.status = 'rejected';
    }

    team.markModified('joinRequests');
    await team.save();

    res.status(200).json({
      success: true,
      message: action === 'approve' ? 'Player added to team' : 'Join request rejected',
    });
  } catch (error) {
    logger.error('Respond To Join Request Error:', error);
    res.status(500).json({ success: false, message: 'Server error responding to join request' });
  }
};

// Captain gets join requests for their team
export const getJoinRequests = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('joinRequests.user', 'fullName email collegeId department graduationYear');
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    if (!team.isCaptain(req.user.userId)) {
      return res.status(403).json({ success: false, message: 'Only captain can view join requests' });
    }

    const pending = team.joinRequests.filter(r => r.status === 'pending');
    res.status(200).json({ success: true, data: pending });
  } catch (error) {
    logger.error('Get Join Requests Error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching join requests' });
  }
};
