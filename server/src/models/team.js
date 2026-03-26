import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    // Team type: 'regular' (player-created) | 'bulk' (admin mock placeholder)
    teamType: {
      type: String,
      enum: ['regular', 'bulk'],
      default: 'regular',
    },

    // Team Info
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
      unique: true,
    },

    tag: {
      type: String,
      trim: true,
      maxlength: 10,
    },

    // Required for regular teams; bulk teams have no game
    game: {
      type: String,
      required: function () { return this.teamType !== 'bulk'; },
      trim: true,
      default: '',
    },

    // Which tournament this bulk team was created for (null for regular teams)
    tournament: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tournament',
      default: null,
    },

    description: {
      type: String,
      maxlength: 500,
    },

    // Team Status
    status: {
      type: String,
      enum: ['active', 'inactive', 'disbanded'],
      default: 'active',
    },

    // Team Members — captain is not set for bulk/mock teams
    captain: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function () { return this.teamType !== 'bulk'; },
      default: null,
    },

    players: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
        isActive: {
          type: Boolean,
          default: true,
        },
      },
    ],

    // Tournament Participation
    tournaments: [
      {
        tournament: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Tournament',
        },
        registeredAt: {
          type: Date,
          default: Date.now,
        },
        status: {
          type: String,
          enum: ['registered', 'approved', 'disqualified', 'withdrawn'],
          default: 'registered',
        },
        finalPosition: Number,
      },
    ],

    joinRequests: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        requestedAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
        message: { type: String, maxlength: 200, default: '' },
      },
    ],

    invitations: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        invitedAt: { type: Date, default: Date.now },
        invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        status: { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
      },
    ],

    // Statistics
    stats: {
      wins: {
        type: Number,
        default: 0,
      },
      losses: {
        type: Number,
        default: 0,
      },
      draws: {
        type: Number,
        default: 0,
      },
      totalMatches: {
        type: Number,
        default: 0,
      },
    },

    // Avatar/Logo
    avatar: {
      type: String,
      default: '',
    },

    // Team Settings
    settings: {
      joinRequest: {
        type: Boolean,
        default: false,
      },
      public: {
        type: Boolean,
        default: false,
      },
    },

    // College Specific
    college: {
      type: String,
      trim: true,
    },

    department: {
      type: String,
      trim: true,
      default: 'All',
    },

    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual Properties
teamSchema.virtual('activePlayers').get(function () {
  return this.players.filter(player => player.isActive);
});

teamSchema.virtual('playerCount').get(function () {
  return this.activePlayers.length;
});

teamSchema.virtual('currentTournaments').get(function () {
  return this.tournaments.filter(
    t => t.status === 'registered' || t.status === 'approved'
  );
});

// Methods
teamSchema.methods.addPlayer = function (userId) {
  // Check if user already in team
  const existingPlayer = this.players.find(
    player => player.user.toString() === userId.toString()
  );

  if (existingPlayer) {
    if (!existingPlayer.isActive) {
      existingPlayer.isActive = true;
      existingPlayer.joinedAt = new Date();
    }
    return false; // Already in team
  }

  this.players.push({
    user: userId,
    joinedAt: new Date(),
    isActive: true,
  });

  return true;
};

teamSchema.methods.removePlayer = function (userId) {
  const playerIndex = this.players.findIndex(
    player => player.user.toString() === userId.toString()
  );

  if (playerIndex > -1) {
    // Soft delete: just mark as inactive
    this.players[playerIndex].isActive = false;
    return true;
  }

  return false;
};

teamSchema.methods.isPlayerInTeam = function (userId) {
  const player = this.players.find(
    player => player.user.toString() === userId.toString() && player.isActive
  );
  return !!player;
};

teamSchema.methods.isCaptain = function (userId) {
  if (!userId) return false;

  const captainId = this.captain.toString();
  const userIdStr = userId.toString();

  return captainId === userIdStr;
};

teamSchema.methods.canManageTeam = function (userId) {
  return this.isCaptain(userId);
};

teamSchema.methods.updateStats = function (result) {
  switch (result) {
    case 'win':
      this.stats.wins += 1;
      break;
    case 'loss':
      this.stats.losses += 1;
      break;
    case 'draw':
      this.stats.draws += 1;
      break;
  }

  this.stats.totalMatches =
    this.stats.wins + this.stats.losses + this.stats.draws;
  return this.stats;
};

teamSchema.methods.registerForTournament = function (tournamentId) {
  const existingRegistration = this.tournaments.find(
    t => t.tournament.toString() === tournamentId.toString()
  );

  if (!existingRegistration) {
    this.tournaments.push({
      tournament: tournamentId,
      status: 'registered',
      registeredAt: new Date(),
    });
    return true;
  }

  return false;
};

teamSchema.methods.withdrawFromTournament = function (tournamentId) {
  const tournamentIndex = this.tournaments.findIndex(
    t => t.tournament.toString() === tournamentId.toString()
  );

  if (tournamentIndex > -1) {
    this.tournaments[tournamentIndex].status = 'withdrawn';
    return true;
  }

  return false;
};

// Static Methods
teamSchema.statics.findByPlayer = function (userId) {
  return this.find({
    'players.user': userId,
    'players.isActive': true,
  });
};

teamSchema.statics.findByCaptain = function (captainId) {
  return this.find({ captain: captainId });
};

teamSchema.statics.findByTournament = function (tournamentId) {
  return this.find({
    'tournaments.tournament': tournamentId,
    'tournaments.status': { $in: ['registered', 'approved'] },
  });
};

// Presave middleware — bulk teams have no captain/players, skip auto-add
teamSchema.pre('save', async function () {
  if (this.teamType === 'bulk') return;
  if (this.isModified('captain') || this.isNew) {
    if (!this.captain) return;
    const captainInPlayers = this.players.some(
      player =>
        player.user.toString() === this.captain.toString() && player.isActive
    );

    if (!captainInPlayers) {
      this.players.push({
        user: this.captain,
        joinedAt: new Date(),
        isActive: true,
      });
    }
  }
});

const Team = mongoose.model('Team', teamSchema);

export default Team;
