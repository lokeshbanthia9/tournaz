import logger from '../utils/logger.js';
import Tournament from '../models/tournament.js';
import Team from '../models/team.js';

// Helper function to get consistent userId
const getUserId = req => {
  return req.user?.userId || req.user?.id || req.user?._id;
};

// Register team for tournament
export const registerTeamForTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    const { teamId } = req.body;
    const userId = getUserId(req);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Check if registration is open
    if (!tournament.canRegister) {
      return res.status(400).json({
        success: false,
        message: 'Registration is not open for this tournament',
      });
    }

    // Check if tournament accepts team registrations
    if (tournament.registrationType === 'solo') {
      return res.status(400).json({
        success: false,
        message: 'This tournament only accepts solo registrations',
      });
    }

    // Check if tournament is full
    if (tournament.isFull) {
      return res.status(400).json({
        success: false,
        message: 'Tournament is full',
      });
    }

    // Get team
    const team = await Team.findById(teamId);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    // Check if user is team captain
    if (!team.isCaptain(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only team captain can register team for tournament',
      });
    }

    // Check if team is already registered
    const alreadyRegistered =
      tournament.registeredTeams?.some(
        registeredTeam => registeredTeam?.team?.toString() === teamId
      ) || false;

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'Team is already registered for this tournament',
      });
    }

    // Check team meets minimum starters requirement
    const minRequired = tournament.minPlayers;
    const maxAllowed = tournament.minPlayers + (tournament.substitutes ?? 0);
    if (team.playerCount < minRequired) {
      return res.status(400).json({
        success: false,
        message: `Team needs at least ${minRequired} players (starters)`,
      });
    }

    // Check if team exceeds starters + substitutes
    if (team.playerCount > maxAllowed) {
      return res.status(400).json({
        success: false,
        message: `Team can have at most ${maxAllowed} players (${minRequired} starters + ${tournament.substitutes} substitutes) for this tournament`,
      });
    }

    // Check department restrictions
    if (
      tournament.department !== 'All' &&
      team.department !== tournament.department
    ) {
      return res.status(400).json({
        success: false,
        message: `Only ${tournament.department} department teams can register`,
      });
    }

    // Register team for tournament
    const autoApprove = tournament.registrationType !== 'team';
    const registration = {
      team: teamId,
      captain: userId,
      registeredAt: new Date(),
      status: autoApprove ? 'approved' : 'pending',
      players:
        team.activePlayers?.map(player => ({
          user: player.user,
          checkedIn: false,
        })) || [],
    };

    // Use findByIdAndUpdate to avoid parallel save issues
    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      {
        $push: { registeredTeams: registration },
      },
      { new: true }
    );

    // Also add tournament to team's tournaments array
    if (team.registerForTournament) {
      await team.registerForTournament(tournament._id);
      await team.save();
    }

    res.status(200).json({
      success: true,
      message: autoApprove
        ? 'Team registered successfully!'
        : 'Team registration submitted. Waiting for approval.',
      data: {
        registration,
        tournamentStatus: updatedTournament.status,
      },
    });
  } catch (error) {
    logger.error('Register Team Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error registering team',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Register solo player for tournament - FIXED VERSION
export const registerSoloForTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    const userId = getUserId(req);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Check if registration is open
    if (!tournament.canRegister) {
      return res.status(400).json({
        success: false,
        message: 'Registration is not open for this tournament',
      });
    }

    // Check if tournament accepts solo registrations
    if (tournament.registrationType === 'team') {
      return res.status(400).json({
        success: false,
        message: 'This tournament only accepts team registrations',
      });
    }

    // Check if already registered as solo
    const alreadyRegistered =
      tournament.soloPlayers?.some(
        player => player?.player?.toString() === userId
      ) || false;

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this tournament',
      });
    }

    // Check if already registered with a team
    const registeredWithTeam =
      tournament.registeredTeams?.some(
        team => team?.captain?.toString() === userId
      ) || false;

    if (registeredWithTeam) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered with a team',
      });
    }

    // Register solo player using findByIdAndUpdate to avoid parallel save
    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          soloPlayers: {
            player: userId,
            registeredAt: new Date(),
            matched: false,
          },
        },
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Registered as solo player successfully!',
      data: {
        playerId: userId,
        registeredAt: new Date(),
        tournamentId: updatedTournament._id,
      },
    });
  } catch (error) {
    logger.error('Register Solo Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error registering solo player',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Approve team registration
export const approveTeamRegistration = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Check if user can manage tournament
    if (!tournament.canUserManage(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to approve team registrations',
      });
    }

    // Find team registration
    const teamRegistration = tournament.registeredTeams?.find(
      team => team?.team?.toString() === req.params.teamId
    );

    if (!teamRegistration) {
      return res.status(404).json({
        success: false,
        message: 'Team registration not found',
      });
    }

    // Check if tournament is full
    if (tournament.isFull && teamRegistration.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Tournament is full. Cannot approve more teams.',
      });
    }

    // Use findByIdAndUpdate to avoid parallel save
    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.tournamentId,
      {
        $set: {
          'registeredTeams.$[elem].status': 'approved',
        },
      },
      {
        new: true,
        arrayFilters: [{ 'elem.team': req.params.teamId }],
      }
    );

    // Update team's tournament status
    const team = await Team.findById(req.params.teamId);
    if (team) {
      const teamTournament = team.tournaments?.find(
        t => t?.tournament?.toString() === tournament._id.toString()
      );
      if (teamTournament) {
        teamTournament.status = 'approved';
        await team.save();
      }
    }

    res.status(200).json({
      success: true,
      message: 'Team registration approved',
      data: updatedTournament.registeredTeams?.find(
        t => t.team.toString() === req.params.teamId
      ),
    });
  } catch (error) {
    logger.error('Approve Team Registration Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error approving team registration',
    });
  }
};

// Reject team registration
export const rejectTeamRegistration = async (req, res) => {
  try {
    const { reason } = req.body;
    const tournament = await Tournament.findById(req.params.tournamentId);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Check if user can manage tournament
    if (!tournament.canUserManage(req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reject team registrations',
      });
    }

    // Find team registration
    const teamRegistration = tournament.registeredTeams?.find(
      team => team?.team?.toString() === req.params.teamId
    );

    if (!teamRegistration) {
      return res.status(404).json({
        success: false,
        message: 'Team registration not found',
      });
    }

    // Use findByIdAndUpdate to avoid parallel save
    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.tournamentId,
      {
        $set: {
          'registeredTeams.$[elem].status': 'rejected',
          'registeredTeams.$[elem].rejectionReason': reason,
        },
      },
      {
        new: true,
        arrayFilters: [{ 'elem.team': req.params.teamId }],
      }
    );

    // Update team's tournament status
    const team = await Team.findById(req.params.teamId);
    if (team) {
      const teamTournament = team.tournaments?.find(
        t => t?.tournament?.toString() === tournament._id.toString()
      );
      if (teamTournament) {
        teamTournament.status = 'disqualified';
        await team.save();
      }
    }

    res.status(200).json({
      success: true,
      message: 'Team registration rejected',
      data: updatedTournament.registeredTeams?.find(
        t => t.team.toString() === req.params.teamId
      ),
    });
  } catch (error) {
    logger.error('Reject Team Registration Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error rejecting team registration',
    });
  }
};

// Withdraw team from tournament
export const withdrawTeamFromTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.tournamentId);
    const team = await Team.findById(req.params.teamId);
    const userId = getUserId(req);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found',
      });
    }

    // Check if user is team captain
    if (!team.isCaptain(userId)) {
      return res.status(403).json({
        success: false,
        message: 'Only team captain can withdraw team from tournament',
      });
    }

    // Find team registration
    const teamRegistration = tournament.registeredTeams?.find(
      reg => reg?.team?.toString() === req.params.teamId
    );

    if (!teamRegistration) {
      return res.status(404).json({
        success: false,
        message: 'Team is not registered for this tournament',
      });
    }

    // Check if tournament has started
    if (tournament.status === 'ongoing' || tournament.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot withdraw after tournament has started',
      });
    }

    // Use findByIdAndUpdate to withdraw team
    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.tournamentId,
      {
        $set: {
          'registeredTeams.$[elem].status': 'withdrawn',
        },
      },
      {
        new: true,
        arrayFilters: [{ 'elem.team': req.params.teamId }],
      }
    );

    // Update team's tournament status
    if (team.withdrawFromTournament) {
      await team.withdrawFromTournament(tournament._id);
      await team.save();
    }

    res.status(200).json({
      success: true,
      message: 'Team withdrawn from tournament successfully',
      data: updatedTournament.registeredTeams?.find(
        t => t.team.toString() === req.params.teamId
      ),
    });
  } catch (error) {
    logger.error('Withdraw Team Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error withdrawing team',
    });
  }
};

// Withdraw solo from tournament
export const withdrawSoloFromTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    const userId = getUserId(req);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Check if tournament has started
    if (tournament.status === 'ongoing' || tournament.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot withdraw after tournament has started',
      });
    }

    // Find solo player index
    const playerIndex = tournament.soloPlayers?.findIndex(
      player => player?.player?.toString() === userId
    );

    if (playerIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'You are not registered as solo player',
      });
    }

    // Use findByIdAndUpdate to remove solo player
    const updatedTournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      {
        $pull: {
          soloPlayers: { player: userId },
        },
      },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Withdrawn from tournament successfully',
      data: {
        tournamentId: updatedTournament._id,
        soloPlayers: updatedTournament.soloPlayers?.length || 0,
      },
    });
  } catch (error) {
    logger.error('Withdraw Solo Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error withdrawing from tournament',
    });
  }
};

// Get tournament registrations
export const getTournamentRegistrations = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('registeredTeams.team', 'name tag avatar department')
      .populate('registeredTeams.captain', 'fullName collegeId department')
      .populate('registeredTeams.players.user', 'fullName collegeId')
      .populate('soloPlayers.player', 'fullName collegeId department');

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Filter registrations based on user permissions
    let registrations = {
      teams: tournament.registeredTeams || [],
      soloPlayers: tournament.soloPlayers || [],
    };

    // If user is not organizer/faculty/admin, hide pending/rejected registrations
    if (!tournament.canUserManage(req.user)) {
      registrations.teams = registrations.teams.filter(
        team => team.status === 'approved'
      );
    }

    const approvedTeamsCount = registrations.teams.filter(
      t => t.status === 'approved'
    ).length;

    res.status(200).json({
      success: true,
      data: {
        tournamentId: tournament._id,
        tournamentName: tournament.name,
        registrationType: tournament.registrationType,
        maxTeams: tournament.maxTeams,
        minPlayers: tournament.minPlayers,
        substitutes: tournament.substitutes,
        currentTeams: approvedTeamsCount,
        currentSoloPlayers: registrations.soloPlayers.length,
        registrations,
      },
    });
  } catch (error) {
    logger.error('Get Registrations Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching registrations',
    });
  }
};

// Check user's registration status for tournament - FIXED VERSION
export const getMyRegistrationStatus = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);
    const userId = getUserId(req);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found',
      });
    }

    // Check if registered with team
    const teamRegistration =
      tournament.registeredTeams?.find(
        team => team?.captain?.toString() === userId
      ) || null;

    // Check if registered as solo
    const soloRegistration =
      tournament.soloPlayers?.find(
        player => player?.player?.toString() === userId
      ) || null;

    // Check if part of any registered team
    let teamMemberRegistration = null;
    for (const team of tournament.registeredTeams || []) {
      const isMember =
        team.players?.some(player => player?.user?.toString() === userId) ||
        false;
      if (isMember) {
        teamMemberRegistration = team;
        break;
      }
    }

    // Calculate if user can register
    const canRegisterTeam =
      tournament.canRegister &&
      tournament.registrationType !== 'solo' &&
      !tournament.isFull &&
      !teamRegistration &&
      !soloRegistration;

    const canRegisterSolo =
      tournament.canRegister &&
      tournament.registrationType !== 'team' &&
      !teamRegistration &&
      !soloRegistration;

    res.status(200).json({
      success: true,
      data: {
        tournamentId: tournament._id,
        tournamentName: tournament.name,
        canRegister: tournament.canRegister,
        isFull: tournament.isFull,
        registrationType: tournament.registrationType,
        teamRegistration,
        soloRegistration,
        teamMemberRegistration,
        canRegisterTeam,
        canRegisterSolo,
      },
    });
  } catch (error) {
    logger.error('Get Registration Status Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching registration status',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};
