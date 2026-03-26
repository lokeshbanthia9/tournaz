// Middleware to require specific roles
export const requireRole = allowedRoles => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      const userRoles = [
        req.user.primaryRole,
        ...(req.user.secondaryRoles || []),
      ];

      // Check if user has required role
      const hasRole = allowedRoles.some(role => userRoles.includes(role));

      if (!hasRole) {
        return res.status(403).json({
          success: false,
          error: `Insufficient permissions. Requires one of: ${allowedRoles.join(
            ', '
          )}`,
        });
      }

      next();
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Role check failed',
      });
    }
  };
};

// Middleware to require organizer role or higher
export const requireOrganizer = requireRole(['organizer', 'faculty', 'admin']);

// Middleware to require faculty role or admin
export const requireFaculty = requireRole(['faculty', 'admin']);

// Middleware to require admin role
export const requireAdmin = requireRole(['admin']);

// Middleware to allow self or admin
export const allowSelfOrAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const targetUserId = req.params.userId || req.params.id;

    // Allow if user is self or admin
    if (req.user.primaryRole === 'admin' || req.user.userId === targetUserId) {
      return next();
    }

    req.status(403).json({
      success: false,
      error: 'Can only access your own data',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Permission check failed',
    });
  }
};

// Middleware to check if user can manage a tournament
export const canManageTournament = async (req, res, next) => {
  try {
    const tournamentId = req.params.id;
    const Tournament = (await import('../models/tournament.js')).default;

    const tournament = await Tournament.findById(tournamentId);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    // Check if user can manage this tournament
    if (!tournament.canUserManage(req.user)) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to manage this tournament',
      });
    }

    // Attach tournament to request for later use
    req.tournament = tournament;
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check tournament permissions',
      details:
        process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Middleware to check if user can approve tournaments(faculty)
export const canApproveTournament = async (req, res, next) => {
  try {
    if (!['faculty', 'admin'].includes(req.user.primaryRole)) {
      return res.status(403).json({
        success: false,
        error: 'Only faculty members can approve tournaments',
      });
    }

    const tournamentId = req.params.id;
    const Tournament = (await import('../models/tournament.js')).default;

    const tournament = await Tournament.findById(tournamentId);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        error: 'Tournament not found',
      });
    }

    // Check if tournament needs approval
    if (!['draft', 'pending_approval'].includes(tournament.status)) {
      return res.status(400).json({
        success: false,
        error: 'Tournament is not pending approval',
      });
    }

    req.tournament = tournament;
    next();
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to check approval permissions',
    });
  }
};
