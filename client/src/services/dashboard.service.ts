import apiClient from '../lib/api-client';
import type { DashboardData, Tournament, Team } from '../types';

class DashboardService {
  // Get comprehensive dashboard data based on user role
  async getDashboardData(): Promise<DashboardData> {
    try {
      const [userResponse, tournamentsResponse, teamsResponse] =
        await Promise.all([
          apiClient.get('/auth/me'),
          apiClient.get('/tournaments?status=registration_open,ongoing'),
          apiClient.get('/teams/my-teams'),
        ]);

      const user = userResponse.data.data.user;
      const availableTournaments =
        tournamentsResponse.data.data?.tournaments || [];
      const myTeams = teamsResponse.data.data?.teams || [];

      // Calculate stats
      const stats = await this.calculateUserStats(user._id, myTeams);

      // Get user's active tournaments (tournaments where user's teams are registered)
      const activeTournaments = await this.getUserActiveTournaments(
        user._id,
        myTeams
      );

      const dashboardData: DashboardData = {
        stats,
        user,
        activeTournaments,
        myTeams,
        availableTournaments,
      };

      // Add role-specific data
      if (user.primaryRole === 'faculty') {
        const [pendingResponse, applicationsResponse] = await Promise.all([
          apiClient.get('/tournaments/pending/approvals'),
          apiClient.get('/faculty/organizer-applications'),
        ]);

        dashboardData.pendingApprovals =
          pendingResponse.data.data?.tournaments || [];
        dashboardData.organizerApplications =
          applicationsResponse.data.data || [];
      }

      if (user.primaryRole === 'organizer') {
        try {
          const myTournamentsResponse = await apiClient.get(
            '/tournaments/organizer/my-tournaments'
          );
          dashboardData.myTournaments =
            myTournamentsResponse.data.data?.tournaments || [];
        } catch (error: any) {
          console.warn(
            'No tournaments found for new organizer:',
            error.message
          );
          // Set empty array instead of throwing error
          dashboardData.myTournaments = [];
        }
      }

      return dashboardData;
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      throw error;
    }
  }

  // Calculate user statistics
  private async calculateUserStats(
    userId: string,
    teams: Team[]
  ): Promise<any> {
    // This is a simplified calculation - adjust based on your actual data
    const tournamentsJoined = teams.reduce(
      (count, team) =>
        count + team.tournaments.filter(t => t.status === 'approved').length,
      0
    );

    const tournamentsWon = teams.reduce(
      (count, team) =>
        count + team.tournaments.filter(t => t.finalPosition === 1).length,
      0
    );

    const matchesPlayed = teams.reduce(
      (count, team) => count + team.stats.totalMatches,
      0
    );

    const wins = teams.reduce((count, team) => count + team.stats.wins, 0);
    const winRate = matchesPlayed > 0 ? (wins / matchesPlayed) * 100 : 0;

    return {
      tournamentsJoined,
      tournamentsWon,
      teamsCount: teams.length,
      matchesPlayed,
      winRate: Math.round(winRate),
      rating: 1500, // Default rating - implement your own logic
    };
  }

  // Get tournaments where user's teams are actively participating
  private async getUserActiveTournaments(
    userId: string,
    teams: Team[]
  ): Promise<Tournament[]> {
    try {
      // Extract tournament IDs from user's teams
      const tournamentIds = teams
        .flatMap(team =>
          team.tournaments
            .filter(t => t.status === 'approved')
            .map(t => t.tournament)
        )
        .filter(
          (id, index, self) =>
            typeof id === 'string' && self.indexOf(id) === index
        );

      if (tournamentIds.length === 0) return [];

      // Fetch these tournaments
      const response = await apiClient.get('/tournaments', {
        params: {
          ids: tournamentIds.join(','),
          status: 'ongoing,registration_open',
        },
      });

      return response.data.data?.tournaments || [];
    } catch (error) {
      console.error('Error fetching active tournaments:', error);
      return [];
    }
  }

  // Quick actions: common for all roles
  getQuickActions(userRole: string) {
    const baseActions = [
      {
        label: 'Browse Tournaments',
        icon: 'Trophy',
        path: '/tournaments',
        color: 'bg-blue-500',
      },
      {
        label: 'My Teams',
        icon: 'Users',
        path: '/teams',
        color: 'bg-green-500',
      },
      {
        label: 'Schedule',
        icon: 'Calendar',
        path: '/schedule',
        color: 'bg-purple-500',
      },
    ];

    if (userRole === 'student') {
      return [
        ...baseActions,
        {
          label: 'Find Team',
          icon: 'Search',
          path: '/teams/search',
          color: 'bg-amber-500',
        },
        {
          label: 'Create Team',
          icon: 'Plus',
          path: '/teams/create',
          color: 'bg-red-500',
        },
        {
          label: 'Become Organizer', // Changed from 'Apply as Organizer'
          icon: 'Crown', // Changed icon
          path: '#apply-organizer', // Use hash to trigger modal
          color: 'bg-indigo-500',
        },
      ];
    }

    if (userRole === 'organizer') {
      return [
        ...baseActions,
        {
          label: 'Create Tournament',
          icon: 'PlusCircle',
          path: '/tournaments/create',
          color: 'bg-red-500',
        },
        {
          label: 'My Tournaments',
          icon: 'List',
          path: '/organizer/tournaments',
          color: 'bg-amber-500',
        },
      ];
    }

    if (userRole === 'faculty') {
      return [
        ...baseActions,
        {
          label: 'Pending Approvals',
          icon: 'CheckCircle',
          path: '/faculty/approvals',
          color: 'bg-red-500',
        },
        {
          label: 'Organizer Apps',
          icon: 'Users',
          path: '/faculty/organizer-applications',
          color: 'bg-amber-500',
        },
      ];
    }

    return baseActions;
  }
}

export default new DashboardService();
