import logger from '../utils/logger.js';
import mongoose from 'mongoose';
import Tournament from '../models/tournament.js';
import Team from '../models/team.js';

// Generates seeded slot positions for a bracket of size n (n must be power of 2).
// buildSeedOrder(8) → [1, 8, 4, 5, 3, 6, 2, 7]
// Guarantees seed 1 vs seed 2 in the final, 1/4 and 2/3 in semis, etc.
function buildSeedOrder(n) {
  if (n === 2) return [1, 2];
  const half = buildSeedOrder(n / 2);
  const result = [];
  for (const s of half) {
    result.push(s);
    result.push(n + 1 - s);
  }
  return result;
}

// Build first-round matches using traditional bracket seeding.
// participants: sorted array (seeded first, then random unseeded).
// nextPowerOf2: bracket size (must be >= participants.length).
function buildFirstRound(participants, nextPowerOf2) {
  const seedPositions = buildSeedOrder(nextPowerOf2);
  const firstRoundMatches = [];
  for (let i = 0; i < nextPowerOf2; i += 2) {
    const posA = seedPositions[i];
    const posB = seedPositions[i + 1];
    const pA = posA <= participants.length ? participants[posA - 1] : null;
    const pB = posB <= participants.length ? participants[posB - 1] : null;
    firstRoundMatches.push({
      matchId: new mongoose.Types.ObjectId().toString(),
      participants: [pA, pB],
      winner: null,
      nextMatchId: null,
    });
  }
  return firstRoundMatches;
}

// Create Tournament
export const createTournament = async (req, res) => {
  try {
    const {
      name,
      description,
      game,
      tournamentType,
      registrationEnd,
      startDate,
      endDate,
      registrationType,
      maxTeams,
      minPlayers,
      substitutes,
      department,
      requiresFacultyApproval,
    } = req.body;

    // Validate organizer role
    if (!['organizer', 'faculty', 'admin'].includes(req.user.primaryRole)) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to create tournaments',
      });
    }

    const tournament = new Tournament({
      name,
      description,
      game,
      tournamentType,
      registrationEnd: new Date(registrationEnd),
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : undefined,
      registrationType,
      maxTeams: maxTeams || 16,
      minPlayers: minPlayers || 5,
      substitutes: substitutes ?? 0,
      department: department || 'All',
      requiresFacultyApproval: requiresFacultyApproval !== false,
      organizer: req.user.userId,
      status: requiresFacultyApproval === false ? 'registration_open' : 'pending_approval',
    });

    await tournament.save();

    res.status(201).json({
      success: true,
      message: tournament.requiresFacultyApproval
        ? 'Tournament created successfully. Please wait for approval.'
        : 'Tournament created successfully.',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Create tournament error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create tournament',
    });
  }
};

// Get all tournaments
// Public platform stats — no auth required
export const getPublicStats = async (req, res) => {
  try {
    const [ongoing, openReg, completed, teamsResult, games] = await Promise.all([
      Tournament.countDocuments({ status: 'ongoing' }),
      Tournament.countDocuments({ status: 'registration_open' }),
      Tournament.countDocuments({ status: 'completed' }),
      Tournament.aggregate([
        { $match: { status: { $in: ['ongoing', 'registration_open', 'completed'] } } },
        {
          $project: {
            approvedCount: {
              $size: {
                $filter: {
                  input: '$registeredTeams',
                  as: 't',
                  cond: { $eq: ['$$t.status', 'approved'] },
                },
              },
            },
          },
        },
        { $group: { _id: null, total: { $sum: '$approvedCount' } } },
      ]),
      Tournament.distinct('game', { status: { $in: ['ongoing', 'registration_open'] } }),
    ]);

    res.json({
      success: true,
      data: {
        ongoingTournaments: ongoing,
        openRegistrations: openReg,
        completedTournaments: completed,
        totalTeamsRegistered: teamsResult[0]?.total ?? 0,
        activeGames: games.length,
      },
    });
  } catch (error) {
    logger.error('Public stats error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch stats' });
  }
};

export const getTournaments = async (req, res) => {
  try {
    // Bulk auto-transition: registration_open → registration_closed when deadline has passed
    await Tournament.updateMany(
      { status: 'registration_open', registrationEnd: { $lt: new Date() } },
      { $set: { status: 'registration_closed' } }
    );

    const {
      status,
      tournamentType,
      department,
      page = 1,
      limit = 10,
      search,
    } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    } else {
      // Faculty and admin can also see pending_approval tournaments
      const isFacultyOrAdmin = req.user && ['faculty', 'admin'].includes(req.user.primaryRole);
      query.status = {
        $in: isFacultyOrAdmin
          ? ['draft', 'pending_approval', 'registration_open', 'registration_closed', 'ongoing', 'completed']
          : ['registration_open', 'registration_closed', 'ongoing', 'completed'],
      };
    }

    if (tournamentType) {
      query.tournamentType = tournamentType;
    }

    if (department && department !== 'All') {
      query.department = department;
    }

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { game: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const tournaments = await Tournament.find(query)
      .populate('organizer', 'fullName email collegeId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Tournament.countDocuments(query);

    res.status(200).json({
      success: true,
      data: {
        tournaments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (error) {
    logger.error('Get tournaments error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tournaments',
    });
  }
};

// Get single tournament
export const getTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('organizer', 'fullName email collegeId')
      .populate('registeredTeams.team', 'name tag description department players tournaments')
      .populate('registeredTeams.captain', 'fullName email collegeId')
      .populate('soloPlayers.player', 'fullName email collegeId department');

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    // Auto-transition: registration_open → registration_closed when deadline has passed
    if (tournament.status === 'registration_open' && tournament.registrationEnd < new Date()) {
      tournament.status = 'registration_closed';
      await tournament.save();
    }

    res.status(200).json({
      success: true,
      data: { tournament },
    });
  } catch (error) {
    logger.error('Get tournament error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tournament',
    });
  }
};

// Update tournament
export const updateTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    const isAdminOrFaculty = ['admin', 'faculty'].includes(req.user.primaryRole);
    const isOrganizer = tournament.organizer.toString() === req.user.userId.toString();

    if (!isAdminOrFaculty && !isOrganizer) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to update this tournament',
      });
    }

    const allowedUpdates = [
      'name',
      'description',
      'game',
      'tournamentType',
      'registrationEnd',
      'startDate',
      'endDate',
      'registrationType',
      'maxTeams',
      'minPlayers',
      'substitutes',
      'department',
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        tournament[field] = req.body[field];
      }
    });

    if (req.body.requiresFacultyApproval !== undefined) {
      tournament.requiresFacultyApproval = req.body.requiresFacultyApproval;
      tournament.status = req.body.requiresFacultyApproval
        ? 'pending_approval'
        : 'registration_open';
    }

    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Tournament updated successfully',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Update tournament error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: errors,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update tournament',
    });
  }
};

// Submit for faculty approval
export const submitForApproval = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    if (tournament.organizer.toString() !== req.user.userId) {
      return res.status(403).json({
        success: false,
        error: 'Only the organizer can submit for approval',
      });
    }

    if (tournament.status === 'pending_approval') {
      return res.status(400).json({
        success: false,
        error: 'Tournament is already submitted for approval',
      });
    }

    if (tournament.status !== 'draft') {
      return res.status(400).json({
        success: false,
        error: `Tournament is already ${tournament.status}`,
      });
    }

    tournament.status = 'pending_approval';
    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Tournament submitted for faculty approval',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Submit for approval error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit for approval',
    });
  }
};

// Faculty/admin approve tournament
export const approveTournament = async (req, res) => {
  try {
    if (!['faculty', 'admin'].includes(req.user.primaryRole)) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to approve tournaments',
      });
    }

    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    if (!['draft', 'pending_approval'].includes(tournament.status)) {
      return res.status(400).json({
        success: false,
        error: 'Tournament is not pending approval',
      });
    }

    tournament.status = 'registration_open';
    tournament.approvalStatus = {
      approved: true,
      approvedBy: req.user.userId,
      approvedAt: new Date(),
    };

    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Tournament approved successfully',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Approve tournament error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to approve tournament',
    });
  }
};

// Faculty/admin reject tournament
export const rejectTournament = async (req, res) => {
  try {
    if (!['faculty', 'admin'].includes(req.user.primaryRole)) {
      return res.status(403).json({
        success: false,
        error: 'You do not have permission to reject tournaments',
      });
    }

    const { rejectionReason } = req.body;

    if (!rejectionReason || rejectionReason.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Rejection reason must be at least 10 characters',
      });
    }

    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    if (!['draft', 'pending_approval'].includes(tournament.status)) {
      return res.status(400).json({
        success: false,
        error: 'Tournament is not pending approval',
      });
    }

    tournament.status = 'rejected';
    tournament.approvalStatus = {
      approved: false,
      approvedBy: req.user.userId,
      approvedAt: new Date(),
      rejectionReason,
    };
    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Tournament rejected',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Reject tournament error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reject tournament',
    });
  }
};

// Delete Tournament
export const deleteTournament = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    const isFacultyOrAdmin = ['faculty', 'admin'].includes(req.user.primaryRole);
    const canManage = tournament.canUserManage(req.user);

    if (!isFacultyOrAdmin && !canManage) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to delete this tournament',
      });
    }

    // Organizers can only delete draft/pending tournaments
    if (!isFacultyOrAdmin) {
      if (
        tournament.status !== 'draft' &&
        tournament.status !== 'pending_approval'
      ) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete tournament after approval. Contact faculty or admin.',
        });
      }
    }

    // Delete all bulk/mock teams that were created for this tournament
    await Team.deleteMany({ teamType: 'bulk', tournament: tournament._id });

    await tournament.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Tournament deleted successfully',
    });
  } catch (error) {
    logger.error('Delete tournament error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete tournament',
    });
  }
};

// ── TEMP: Mock 16-team double elimination bracket ─────────────────────────
// ── TEMP: Dynamic double-elimination bracket generator ─────────────────────

function nextPow2(n) {
  let p = 2;
  while (p < n) p <<= 1;
  return p;
}

function wbRoundName(rI, total) {
  const fromEnd = total - 1 - rI;
  if (fromEnd === 0) return 'Winners Final';
  if (fromEnd === 1) return 'Winners Semifinals';
  if (fromEnd === 2) return 'Winners Quarterfinals';
  return `Winners Round ${rI + 1}`;
}

function lbRoundName(rI, total) {
  const fromEnd = total - 1 - rI;
  if (fromEnd === 0) return 'Losers Final';
  if (fromEnd === 1) return 'Losers Semifinals';
  if (fromEnd === 2) return 'Losers Quarterfinals';
  return `Losers Round ${rI + 1}`;
}

export const getMockDEDynamic = (req, res) => {
  const raw = parseInt(req.query.teams ?? '16', 10);
  if (isNaN(raw) || raw < 2 || raw > 128) {
    return res.status(400).json({ success: false, error: 'teams must be between 2 and 128' });
  }

  const N = raw;
  const P = nextPow2(N);   // bracket size (next power of 2)
  const n = Math.log2(P);  // number of WB rounds

  // Random team names — shuffle Team 1..N (shuffled name = seed assignment)
  const names = Array.from({ length: N }, (_, i) => `Team ${i + 1}`);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }

  const mkP = name => ({ id: name.toLowerCase().replace(/\s+/g, '-'), name });

  // Use seededSlots for correct bye distribution (same as SE)
  const seedOrder = seededSlots(P);
  const slots = seedOrder.map(seed => (seed <= N ? names[seed - 1] : null));

  // ── WB ────────────────────────────────────────────────────────────────
  // R1: real teams + byes, seeded correctly
  const wbR1Matches = Array.from({ length: P / 2 }, (_, mI) => {
    const p0 = slots[2 * mI]     ? mkP(slots[2 * mI])     : null;
    const p1 = slots[2 * mI + 1] ? mkP(slots[2 * mI + 1]) : null;
    const bye = !p1;
    return {
      matchId: `wb-r1-m${mI + 1}`,
      participants: [p0, p1],
      winner: bye ? p0 : null,
      scores: null,
      winType: bye ? 'bye' : null,
      sources: [null, bye ? 'BYE' : null],
    };
  });

  const wbRounds = [{ name: wbRoundName(0, n), matches: wbR1Matches }];

  for (let rI = 1; rI < n; rI++) {
    const matchCount = P / Math.pow(2, rI + 1);
    wbRounds.push({
      name: wbRoundName(rI, n),
      matches: Array.from({ length: matchCount }, (_, mI) => ({
        matchId: `wb-r${rI + 1}-m${mI + 1}`,
        participants: [null, null],
        winner: null,
        scores: null,
        sources: [`Winner of WB ${rI}.${2 * mI + 1}`, `Winner of WB ${rI}.${2 * mI + 2}`],
      })),
    });
  }

  // ── LB ────────────────────────────────────────────────────────────────
  // Structure: 2*(n-1) rounds, alternating consolidation (even rI) / feed (odd rI)
  const lbTotal = 2 * (n - 1);
  const lbRounds = [];

  for (let rI = 0; rI < lbTotal; rI++) {
    const effectiveR  = Math.floor(rI / 2);
    const matchCount  = P / (4 * Math.pow(2, effectiveR));

    lbRounds.push({
      name: lbRoundName(rI, lbTotal),
      matches: Array.from({ length: matchCount }, (_, mI) => {
        let sources;
        if (rI === 0) {
          // First consolidation: pair up WB R1 losers
          sources = [`Loser of WB 1.${2 * mI + 1}`, `Loser of WB 1.${2 * mI + 2}`];
        } else if (rI % 2 === 1) {
          // Feed round: LB survivor + WB loser drops in
          const wbRound = Math.floor(rI / 2) + 2;
          sources = [`Winner of LB ${rI}.${mI + 1}`, `Loser of WB ${wbRound}.${mI + 1}`];
        } else {
          // Consolidation: pair up winners of previous feed round
          sources = [`Winner of LB ${rI}.${2 * mI + 1}`, `Winner of LB ${rI}.${2 * mI + 2}`];
        }
        return {
          matchId: `lb-r${rI + 1}-m${mI + 1}`,
          participants: [null, null],
          winner: null,
          scores: null,
          sources,
        };
      }),
    });
  }

  // ── GF ────────────────────────────────────────────────────────────────
  const gfSources = n === 1
    ? ['Winner of WB 1.1', 'Loser of WB 1.1']
    : [`Winner of WB ${n}.1`, `Winner of LB ${lbTotal}.1`];

  const grandFinals = [{
    name: 'Grand Final',
    matches: [{
      matchId: 'gf-m1',
      participants: [null, null],
      winner: null,
      scores: null,
      sources: gfSources,
    }],
  }];

  res.json({
    success: true,
    data: {
      bracket: {
        type: 'double-elimination',
        winnersBracket: wbRounds,
        losersBracket: lbRounds,
        grandFinals,
      },
    },
  });
};

// ── TEMP: Dynamic single-elimination bracket generator ─────────────────────

// Generates bracket slot ordering so that seed 1 vs P, P/2+1 vs P/2, etc.
// When N < P, seeds > N become byes — this distributes them evenly rather
// than clumping all byes at the bottom.
function seededSlots(P) {
  if (P === 1) return [1];
  const half = seededSlots(P / 2);
  const result = [];
  for (const s of half) {
    result.push(s);
    result.push(P + 1 - s);
  }
  return result;
}

function seRoundName(rI, total) {
  const fromEnd = total - 1 - rI;
  if (fromEnd === 0) return 'Grand Final';
  if (fromEnd === 1) return 'Semifinals';
  if (fromEnd === 2) return 'Quarterfinals';
  return `Round ${rI + 1}`;
}

export const getMockSEDynamic = (req, res) => {
  const raw = parseInt(req.query.teams ?? '16', 10);
  if (isNaN(raw) || raw < 2 || raw > 128) {
    return res.status(400).json({ success: false, error: 'teams must be between 2 and 128' });
  }

  const N = raw;
  const P = nextPow2(N);
  const n = Math.log2(P); // total rounds

  // Team i gets seed i — no shuffle
  const mkP = seed => ({ id: `team-${seed}`, name: `Team ${seed}` });

  // Standard bracket slot ordering: seed 1 vs P, P/2+1 vs P/2, etc.
  // Seeds > N become byes (null slots).
  const seedOrder = seededSlots(P);
  const slots = seedOrder.map(seed => (seed <= N ? seed : null));

  // ── Round 1 ───────────────────────────────────────────────────────────
  // matchWinners: matchId → participant — only set when a bye auto-advances a team
  const matchWinners = {};

  const r1Matches = Array.from({ length: P / 2 }, (_, mI) => {
    const s0 = slots[2 * mI];
    const s1 = slots[2 * mI + 1];
    const p0 = s0 != null ? mkP(s0) : null;
    const p1 = s1 != null ? mkP(s1) : null;
    const bye = p1 === null; // p0 always present; seeding places byes opposite real seeds
    const id = `r1-m${mI + 1}`;
    if (bye) matchWinners[id] = p0; // auto-advance
    return {
      matchId: id,
      participants: [p0, p1],
      winner: bye ? p0 : null,
      scores: null,
      winType: bye ? 'bye' : null,
      sources: [null, bye ? 'BYE' : null],
    };
  });

  const rounds = [{ name: seRoundName(0, n), matches: r1Matches }];

  // ── Subsequent rounds ─────────────────────────────────────────────────
  // Propagate bye winners into participant slots. A match with both participants
  // already determined (each source was a bye) shows the teams immediately but
  // has no winner — it's a real match yet to be played.
  for (let rI = 1; rI < n; rI++) {
    const prevMatches = rounds[rI - 1].matches;
    const matchCount  = prevMatches.length / 2;

    const roundMatches = Array.from({ length: matchCount }, (_, mI) => {
      const srcA = prevMatches[2 * mI].matchId;
      const srcB = prevMatches[2 * mI + 1].matchId;
      const p0 = matchWinners[srcA] ?? null;
      const p1 = matchWinners[srcB] ?? null;
      return {
        matchId: `r${rI + 1}-m${mI + 1}`,
        participants: [p0, p1],
        winner: null,
        scores: null,
        sources: [
          p0 ? null : `Winner of ${rI}.${2 * mI + 1}`,
          p1 ? null : `Winner of ${rI}.${2 * mI + 2}`,
        ],
      };
    });

    rounds.push({ name: seRoundName(rI, n), matches: roundMatches });
    // No entries added to matchWinners here — these are all real matches
    // whose results aren't known yet.
  }

  res.json({
    success: true,
    data: { bracket: { type: 'single-elimination', rounds } },
  });
};

// Get tournaments needing approval (faculty/admin)
export const getPendingApprovals = async (req, res) => {
  try {
    if (!['faculty', 'admin'].includes(req.user.primaryRole)) {
      return res.status(403).json({
        success: false,
        error: 'Only faculty can view pending approvals',
      });
    }

    const tournaments = await Tournament.find({
      status: { $in: ['draft', 'pending_approval'] },
      requiresFacultyApproval: true,
    })
      .populate('organizer', 'fullName email collegeId department')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: { tournaments },
    });
  } catch (error) {
    logger.error('Get pending approvals error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch pending approvals',
    });
  }
};

// Generate Bracket
export const generateBracket = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('registeredTeams.team')
      .populate('soloPlayers.player');

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    const canManage = tournament.canUserManage(req.user);
    if (!canManage && req.user.primaryRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to manage this tournament',
      });
    }

    if (!['single-elimination', 'double-elimination'].includes(tournament.tournamentType)) {
      return res.status(400).json({
        success: false,
        error: 'Only single-elimination and double-elimination are supported',
      });
    }

    if (tournament.bracketStarted) {
      return res.status(400).json({
        success: false,
        error: 'Bracket has already been started and cannot be regenerated',
      });
    }

    let participants = [];
    if (
      tournament.registrationType === 'team' ||
      tournament.registrationType === 'hybrid'
    ) {
      const approvedTeams = tournament.registeredTeams.filter(
        t => t.status === 'approved'
      );
      participants = [
        ...participants,
        ...approvedTeams.map(t => ({
          id: t.team._id,
          name: t.team.name,
          type: 'team',
          seed: t.seed || null,
        })),
      ];
    }
    if (
      tournament.registrationType === 'solo' ||
      tournament.registrationType === 'hybrid'
    ) {
      participants = [
        ...participants,
        ...tournament.soloPlayers.map(p => ({
          id: p.player._id,
          name: p.player.fullName || 'Solo Player',
          type: 'solo',
          seed: null,
        })),
      ];
    }

    if (participants.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'Not enough participants to generate a bracket (minimum 2)',
      });
    }

    // Traditional seeding: sort by seed ascending, unseeded go last (random order)
    const seeded = participants.filter(p => p.seed != null).sort((a, b) => a.seed - b.seed);
    const unseeded = participants.filter(p => p.seed == null).sort(() => Math.random() - 0.5);
    participants = [...seeded, ...unseeded];

    const numParticipants = participants.length;
    const nextPowerOf2 = Math.pow(2, Math.ceil(Math.log2(numParticipants)));

    if (tournament.tournamentType === 'single-elimination') {
      const firstRoundMatches = buildFirstRound(participants, nextPowerOf2);

      const rounds = [];
      rounds.push(firstRoundMatches);

      let currentRoundMatches = firstRoundMatches;

      while (currentRoundMatches.length > 1) {
        const nextRoundMatches = [];
        for (let i = 0; i < currentRoundMatches.length; i += 2) {
          const nextMatchId = new mongoose.Types.ObjectId().toString();
          currentRoundMatches[i].nextMatchId = nextMatchId;
          if (currentRoundMatches[i + 1]) {
            currentRoundMatches[i + 1].nextMatchId = nextMatchId;
          }

          nextRoundMatches.push({
            matchId: nextMatchId,
            participants: [null, null],
            winner: null,
            nextMatchId: null,
          });
        }
        rounds.push(nextRoundMatches);
        currentRoundMatches = nextRoundMatches;
      }

      rounds[0].forEach((match, index) => {
        if (match.participants[1] === null && match.participants[0] !== null) {
          match.winner = match.participants[0];
          const nextMatch = rounds[1]?.find(m => m.matchId === match.nextMatchId);
          if (nextMatch) {
            const slotIndex = index % 2;
            nextMatch.participants[slotIndex] = match.participants[0];
          }
        }
      });

      tournament.bracket = { rounds };
    } else {
      // double-elimination
      const P = nextPowerOf2;
      const n = Math.log2(P); // number of WB rounds

      // WB R1: use buildFirstRound (seeded ordering, byes for non-power-of-2 counts)
      const wbR1Raw = buildFirstRound(participants, P);
      const wbR1Matches = wbR1Raw.map(match => {
        const bye = match.participants[1] === null && match.participants[0] !== null;
        return {
          matchId: match.matchId,
          participants: match.participants,
          winner: bye ? match.participants[0] : null,
          scores: null,
          winType: bye ? 'bye' : null,
        };
      });

      const wbRounds = [{ name: wbRoundName(0, n), matches: wbR1Matches }];

      for (let rI = 1; rI < n; rI++) {
        const matchCount = P / Math.pow(2, rI + 1);
        wbRounds.push({
          name: wbRoundName(rI, n),
          matches: Array.from({ length: matchCount }, () => ({
            matchId: new mongoose.Types.ObjectId().toString(),
            participants: [null, null],
            winner: null,
            scores: null,
            winType: null,
          })),
        });
      }

      // Propagate WB R1 bye winners to WB R2
      if (wbRounds.length > 1) {
        wbR1Matches.forEach((match, mI) => {
          if (match.winner) {
            const nextMatch = wbRounds[1].matches[Math.floor(mI / 2)];
            if (nextMatch && nextMatch.participants[mI % 2] === null) {
              nextMatch.participants[mI % 2] = match.winner;
            }
          }
        });
      }

      // LB: 2*(n-1) rounds alternating consolidation (even rI) / feed (odd rI)
      const lbTotal = 2 * (n - 1);
      const lbRounds = [];
      for (let rI = 0; rI < lbTotal; rI++) {
        const effectiveR = Math.floor(rI / 2);
        const matchCount = P / (4 * Math.pow(2, effectiveR));
        lbRounds.push({
          name: lbRoundName(rI, lbTotal),
          matches: Array.from({ length: matchCount }, () => ({
            matchId: new mongoose.Types.ObjectId().toString(),
            participants: [null, null],
            winner: null,
            scores: null,
            winType: null,
          })),
        });
      }

      // GF
      const grandFinals = [{
        name: 'Grand Final',
        matches: [{
          matchId: new mongoose.Types.ObjectId().toString(),
          participants: [null, null],
          winner: null,
          scores: null,
          winType: null,
        }],
      }];

      // Propagate WB R1 bye losers (null) — no-op; bye matches have no loser to drop
      // Propagate WB R1 real match participants into LB R0 slots (both slots start null; filled when WB R1 results come in)

      tournament.bracket = { type: 'double-elimination', winnersBracket: wbRounds, losersBracket: lbRounds, grandFinals };
    }

    tournament.bracketGenerated = true;
    tournament.markModified('bracket');
    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Bracket generated successfully',
      data: { bracket: tournament.bracket },
    });
  } catch (error) {
    logger.error('Generate bracket error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate bracket',
    });
  }
};

// Reset Bracket (faculty/admin only) — clears all results and regenerates fresh
export const resetBracket = async (req, res) => {
  try {
    if (!['faculty', 'admin'].includes(req.user.primaryRole)) {
      return res.status(403).json({ success: false, error: 'Only faculty or admin can reset the bracket' });
    }

    const tournament = await Tournament.findById(req.params.id)
      .populate('registeredTeams.team')
      .populate('soloPlayers.player');

    if (!tournament) {
      return res.status(404).json({ success: false, error: 'Tournament not found' });
    }

    if (!tournament.bracketGenerated) {
      return res.status(400).json({ success: false, error: 'No bracket to reset' });
    }

    // Re-run the same seeded bracket generation logic
    let participants = [];
    if (tournament.registrationType === 'team' || tournament.registrationType === 'hybrid') {
      const approvedTeams = tournament.registeredTeams.filter(t => t.status === 'approved');
      participants = [
        ...participants,
        ...approvedTeams.map(t => ({ id: t.team._id, name: t.team.name, type: 'team', seed: t.seed || null })),
      ];
    }
    if (tournament.registrationType === 'solo' || tournament.registrationType === 'hybrid') {
      participants = [
        ...participants,
        ...tournament.soloPlayers.map(p => ({ id: p.player._id, name: p.player.fullName || 'Solo Player', type: 'solo', seed: null })),
      ];
    }

    if (participants.length < 2) {
      return res.status(400).json({ success: false, error: 'Not enough participants to generate a bracket' });
    }

    const seeded = participants.filter(p => p.seed != null).sort((a, b) => a.seed - b.seed);
    const unseeded = participants.filter(p => p.seed == null).sort(() => Math.random() - 0.5);
    participants = [...seeded, ...unseeded];

    const numParticipants = participants.length;
    const nextPowerOf2 = Math.pow(2, Math.ceil(Math.log2(numParticipants)));

    if (tournament.tournamentType === 'double-elimination') {
      const P = nextPowerOf2;
      const n = Math.log2(P);

      const wbR1Raw = buildFirstRound(participants, P);
      const wbR1Matches = wbR1Raw.map(match => {
        const bye = match.participants[1] === null && match.participants[0] !== null;
        return {
          matchId: match.matchId,
          participants: match.participants,
          winner: bye ? match.participants[0] : null,
          scores: null,
          winType: bye ? 'bye' : null,
        };
      });

      const wbRounds = [{ name: wbRoundName(0, n), matches: wbR1Matches }];
      for (let rI = 1; rI < n; rI++) {
        const matchCount = P / Math.pow(2, rI + 1);
        wbRounds.push({
          name: wbRoundName(rI, n),
          matches: Array.from({ length: matchCount }, () => ({
            matchId: new mongoose.Types.ObjectId().toString(),
            participants: [null, null],
            winner: null,
            scores: null,
            winType: null,
          })),
        });
      }
      if (wbRounds.length > 1) {
        wbR1Matches.forEach((match, mI) => {
          if (match.winner) {
            const nextMatch = wbRounds[1].matches[Math.floor(mI / 2)];
            if (nextMatch && nextMatch.participants[mI % 2] === null) nextMatch.participants[mI % 2] = match.winner;
          }
        });
      }

      const lbTotal = 2 * (n - 1);
      const lbRounds = [];
      for (let rI = 0; rI < lbTotal; rI++) {
        const effectiveR = Math.floor(rI / 2);
        const matchCount = P / (4 * Math.pow(2, effectiveR));
        lbRounds.push({
          name: lbRoundName(rI, lbTotal),
          matches: Array.from({ length: matchCount }, () => ({
            matchId: new mongoose.Types.ObjectId().toString(),
            participants: [null, null],
            winner: null,
            scores: null,
            winType: null,
          })),
        });
      }

      const grandFinals = [{
        name: 'Grand Final',
        matches: [{
          matchId: new mongoose.Types.ObjectId().toString(),
          participants: [null, null],
          winner: null,
          scores: null,
          winType: null,
        }],
      }];

      tournament.bracket = { type: 'double-elimination', winnersBracket: wbRounds, losersBracket: lbRounds, grandFinals };
    } else {
      const firstRoundMatches = buildFirstRound(participants, nextPowerOf2);

      const rounds = [firstRoundMatches];
      let currentRoundMatches = firstRoundMatches;
      while (currentRoundMatches.length > 1) {
        const nextRoundMatches = [];
        for (let i = 0; i < currentRoundMatches.length; i += 2) {
          const nextMatchId = new mongoose.Types.ObjectId().toString();
          currentRoundMatches[i].nextMatchId = nextMatchId;
          if (currentRoundMatches[i + 1]) currentRoundMatches[i + 1].nextMatchId = nextMatchId;
          nextRoundMatches.push({ matchId: nextMatchId, participants: [null, null], winner: null, nextMatchId: null });
        }
        rounds.push(nextRoundMatches);
        currentRoundMatches = nextRoundMatches;
      }

      rounds[0].forEach((match, index) => {
        if (match.participants[1] === null && match.participants[0] !== null) {
          match.winner = match.participants[0];
          const nextMatch = rounds[1]?.find(m => m.matchId === match.nextMatchId);
          if (nextMatch) nextMatch.participants[index % 2] = match.participants[0];
        }
      });

      tournament.bracket = { rounds };
    }

    tournament.bracketGenerated = true;
    tournament.bracketStarted = false;
    tournament.status = 'registration_open';
    tournament.winner = undefined;
    tournament.markModified('bracket');
    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Bracket reset and regenerated successfully',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Reset bracket error:', error);
    res.status(500).json({ success: false, error: 'Failed to reset bracket' });
  }
};

// Update Seeds for registered teams
export const updateSeeds = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({ success: false, error: 'Tournament not found' });
    }

    // Faculty, admin, or organizer can update seeds
    const isOrganizer = tournament.organizer.toString() === req.user.userId.toString();
    if (!['faculty', 'admin'].includes(req.user.primaryRole) && !isOrganizer) {
      return res.status(403).json({ success: false, error: 'Not authorized to update seeds' });
    }

    if (tournament.bracketStarted) {
      return res.status(400).json({ success: false, error: 'Cannot update seeds after bracket has started' });
    }

    const { seeds } = req.body; // [{ teamId, seed }]
    if (!Array.isArray(seeds)) {
      return res.status(400).json({ success: false, error: 'seeds must be an array of { teamId, seed }' });
    }

    const seedMap = {};
    for (const entry of seeds) {
      if (entry.teamId) seedMap[entry.teamId.toString()] = entry.seed;
    }

    for (const reg of tournament.registeredTeams) {
      const teamId = reg.team.toString();
      if (teamId in seedMap) {
        reg.seed = seedMap[teamId] || null;
      }
    }

    tournament.markModified('registeredTeams');
    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Seeds updated successfully',
      data: { registeredTeams: tournament.registeredTeams },
    });
  } catch (error) {
    logger.error('Update seeds error:', error);
    res.status(500).json({ success: false, error: 'Failed to update seeds' });
  }
};

// Start Bracket (locks seeding, sets status to ongoing)
export const startBracket = async (req, res) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({ success: false, error: 'Tournament not found' });
    }

    const isOrganizer = tournament.organizer.toString() === req.user.userId.toString();
    if (!['faculty', 'admin'].includes(req.user.primaryRole) && !isOrganizer) {
      return res.status(403).json({ success: false, error: 'Not authorized to start bracket' });
    }

    if (!tournament.bracketGenerated) {
      return res.status(400).json({ success: false, error: 'Bracket has not been generated yet' });
    }

    if (tournament.bracketStarted) {
      return res.status(400).json({ success: false, error: 'Bracket has already been started' });
    }

    tournament.bracketStarted = true;
    tournament.status = 'ongoing';
    await tournament.save();

    res.status(200).json({
      success: true,
      message: 'Tournament started! Bracket is now locked.',
      data: { tournament },
    });
  } catch (error) {
    logger.error('Start bracket error:', error);
    res.status(500).json({ success: false, error: 'Failed to start bracket' });
  }
};

// Report Match Result
export const reportMatchResult = async (req, res) => {
  try {
    const { matchId } = req.params;
    const { winnerId, scores, winType } = req.body;

    if (!winnerId) {
      return res.status(400).json({ success: false, error: 'winnerId is required' });
    }

    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({ success: false, error: 'Tournament not found' });
    }

    const canManage = tournament.canUserManage(req.user);
    if (!canManage && req.user.primaryRole !== 'admin') {
      return res.status(403).json({ success: false, error: 'Not authorized to manage this tournament' });
    }

    if (!tournament.bracketGenerated || !tournament.bracket) {
      return res.status(400).json({ success: false, error: 'Bracket has not been generated' });
    }

    if (tournament.status !== 'ongoing') {
      return res.status(400).json({ success: false, error: 'Tournament is not ongoing' });
    }

    if (tournament.tournamentType === 'double-elimination') {
      // ── DE match result reporting ─────────────────────────────────────────
      const wb = tournament.bracket.winnersBracket;
      const lb = tournament.bracket.losersBracket;
      const gfMatch = tournament.bracket.grandFinals[0].matches[0];

      let section = null, rI = -1, mI = -1, match = null;

      outer: for (let r = 0; r < wb.length; r++) {
        for (let m = 0; m < wb[r].matches.length; m++) {
          if (wb[r].matches[m].matchId === matchId) {
            section = 'wb'; rI = r; mI = m; match = wb[r].matches[m]; break outer;
          }
        }
      }
      if (!match) {
        outer: for (let r = 0; r < lb.length; r++) {
          for (let m = 0; m < lb[r].matches.length; m++) {
            if (lb[r].matches[m].matchId === matchId) {
              section = 'lb'; rI = r; mI = m; match = lb[r].matches[m]; break outer;
            }
          }
        }
      }
      if (!match) {
        if (gfMatch.matchId === matchId) { section = 'gf'; match = gfMatch; }
        else return res.status(404).json({ success: false, error: 'Match not found' });
      }

      if (!match.participants[0] || !match.participants[1]) {
        return res.status(400).json({ success: false, error: 'Match is not ready (missing participants)' });
      }

      const isEdit = !!match.winner;
      const prevWinnerId = match.winner?.id?.toString() ?? null;

      // Locking: prevent editing if next-in-winner-direction already has a winner
      if (isEdit) {
        let nextWinMatch = null;
        let oldSlot = -1;
        if (section === 'wb') {
          if (rI + 1 < wb.length) { nextWinMatch = wb[rI + 1].matches[Math.floor(mI / 2)]; oldSlot = mI % 2; }
          else { nextWinMatch = gfMatch; oldSlot = 0; }
        } else if (section === 'lb') {
          if (rI + 1 < lb.length) {
            if (rI % 2 === 0) { nextWinMatch = lb[rI + 1].matches[mI]; oldSlot = 0; }
            else { nextWinMatch = lb[rI + 1].matches[Math.floor(mI / 2)]; oldSlot = mI % 2; }
          } else { nextWinMatch = gfMatch; oldSlot = 1; }
        }
        if (nextWinMatch && nextWinMatch.winner) {
          return res.status(400).json({ success: false, error: 'Cannot update: the next match result has already been recorded' });
        }
        // Clear old winner from next match participant slot
        if (nextWinMatch && oldSlot >= 0 && nextWinMatch.participants[oldSlot]?.id?.toString() === prevWinnerId) {
          nextWinMatch.participants[oldSlot] = null;
        }
      }

      const winner = match.participants.find(p => p && p.id.toString() === winnerId.toString());
      if (!winner) return res.status(400).json({ success: false, error: 'Winner must be a participant of this match' });
      const loser = match.participants.find(p => p && p.id.toString() !== winnerId.toString()) ?? null;

      match.winner = winner;
      match.scores = scores || [null, null];
      match.winType = winType || 'normal';

      // Propagate winner forward
      if (section === 'wb') {
        if (rI + 1 < wb.length) wb[rI + 1].matches[Math.floor(mI / 2)].participants[mI % 2] = winner;
        else gfMatch.participants[0] = winner;
        // Propagate loser to LB (first report only)
        if (!isEdit && loser) {
          if (lb.length === 0) {
            gfMatch.participants[1] = loser;
          } else if (rI === 0) {
            const lbMatch = lb[0]?.matches[Math.floor(mI / 2)];
            if (lbMatch) lbMatch.participants[mI % 2] = loser;
          } else {
            const lbRound = 2 * rI - 1;
            const lbMatch = lb[lbRound]?.matches[mI];
            if (lbMatch) lbMatch.participants[1] = loser;
          }
        }
      } else if (section === 'lb') {
        if (rI + 1 < lb.length) {
          if (rI % 2 === 0) lb[rI + 1].matches[mI].participants[0] = winner;
          else lb[rI + 1].matches[Math.floor(mI / 2)].participants[mI % 2] = winner;
        } else {
          gfMatch.participants[1] = winner;
        }
      } else if (section === 'gf') {
        tournament.status = 'completed';
        tournament.winner = { team: winner.id, declaredAt: new Date() };
      }

      tournament.markModified('bracket');
      await tournament.save();

      return res.status(200).json({
        success: true,
        message: isEdit ? 'Match result updated' : 'Match result recorded',
        data: { bracket: tournament.bracket, status: tournament.status },
      });
    }

    // ── SE match result reporting ─────────────────────────────────────────
    let targetMatch = null;
    let targetRoundIndex = -1;
    let matchIndexInRound = -1;

    for (let rIdx = 0; rIdx < tournament.bracket.rounds.length; rIdx++) {
      const mIdx = tournament.bracket.rounds[rIdx].findIndex(m => m.matchId === matchId);
      if (mIdx !== -1) {
        targetMatch = tournament.bracket.rounds[rIdx][mIdx];
        targetRoundIndex = rIdx;
        matchIndexInRound = mIdx;
        break;
      }
    }

    if (!targetMatch) {
      return res.status(404).json({ success: false, error: 'Match not found' });
    }

    if (!targetMatch.participants[0] || !targetMatch.participants[1]) {
      return res.status(400).json({ success: false, error: 'Match is not ready (missing participants)' });
    }

    // If match already has a result, check if it can be updated
    if (targetMatch.winner) {
      if (targetMatch.nextMatchId) {
        for (const round of tournament.bracket.rounds) {
          const nextMatch = round.find(m => m.matchId === targetMatch.nextMatchId);
          if (nextMatch && nextMatch.winner) {
            return res.status(400).json({
              success: false,
              error: 'Cannot update: the next match result has already been recorded',
            });
          }
        }
      }
      // Clear old winner from next match slot so the new winner can be placed
      if (targetMatch.nextMatchId) {
        for (const round of tournament.bracket.rounds) {
          const nextMatch = round.find(m => m.matchId === targetMatch.nextMatchId);
          if (nextMatch) {
            const slotIndex = matchIndexInRound % 2;
            if (nextMatch.participants[slotIndex]?.id?.toString() === targetMatch.winner.id?.toString()) {
              nextMatch.participants[slotIndex] = null;
            }
            break;
          }
        }
      }
    }

    const winner = targetMatch.participants.find(p => p && p.id.toString() === winnerId.toString());
    if (!winner) {
      return res.status(400).json({ success: false, error: 'Winner must be a participant of this match' });
    }

    targetMatch.winner = winner;
    targetMatch.scores = scores || [null, null];
    targetMatch.winType = winType || 'normal';

    if (targetMatch.nextMatchId) {
      for (const round of tournament.bracket.rounds) {
        const nextMatch = round.find(m => m.matchId === targetMatch.nextMatchId);
        if (nextMatch) {
          const slotIndex = matchIndexInRound % 2;
          nextMatch.participants[slotIndex] = winner;
          break;
        }
      }
    } else {
      tournament.status = 'completed';
      tournament.winner = { team: winner.id, declaredAt: new Date() };
    }

    tournament.markModified('bracket');
    await tournament.save();

    res.status(200).json({
      success: true,
      message: targetMatch.winner ? 'Match result updated' : 'Match result recorded',
      data: { bracket: tournament.bracket, status: tournament.status },
    });
  } catch (error) {
    logger.error('Report match result error:', error);
    res.status(500).json({ success: false, error: 'Failed to report match result' });
  }
};
