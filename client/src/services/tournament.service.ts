import api from '../lib/api-client';
import type { Tournament, ApiResponse } from '../types';

// Tournament creation data interface
export interface CreateTournamentData {
  name: string;
  description: string;
  game: string;
  tournamentType:
    | 'single-elimination'
    | 'double-elimination'
    | 'round-robin'
    | 'swiss';
  registrationEnd: string;
  startDate: string;
  endDate?: string;
  registrationType: 'team' | 'solo' | 'hybrid';
  maxTeams?: number;
  minPlayers?: number;
  substitutes?: number;
  department?: string;
  requiresFacultyApproval?: boolean;
  registrationStart?: string;
}

export interface PublicStats {
  ongoingTournaments: number;
  openRegistrations: number;
  completedTournaments: number;
  totalTeamsRegistered: number;
  activeGames: number;
}

// Public platform stats — no auth required
export const getPublicStats = async (): Promise<ApiResponse<PublicStats>> => {
  const response = await api.get<ApiResponse<PublicStats>>('/tournaments/public-stats');
  return response.data;
};

// Tournament filters interface
export interface TournamentFilters {
  status?: string;
  tournamentType?: string;
  department?: string;
  page?: number;
  limit?: number;
  search?: string;
}

// Get all tournaments with filters
export const getTournaments = async (filters: TournamentFilters = {}) => {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      params.append(key, value.toString());
    }
  });

  const response = await api.get<
    ApiResponse<{
      tournaments: Tournament[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    }>
  >(`/tournaments?${params.toString()}`);
  return response.data;
};

// Get single tournament
export const getTournament = async (id: string) => {
  const response = await api.get<ApiResponse<{ tournament: Tournament }>>(
    `/tournaments/${id}`
  );
  return response.data;
};

// Create tournament
export const createTournament = async (data: CreateTournamentData) => {
  const response = await api.post<ApiResponse<{ tournament: Tournament }>>(
    '/tournaments',
    data
  );
  return response.data;
};

// Update tournament
export const updateTournament = async (
  id: string,
  data: Partial<CreateTournamentData>
) => {
  const response = await api.put<ApiResponse<{ tournament: Tournament }>>(
    `/tournaments/${id}`,
    data
  );
  return response.data;
};

// Delete tournament
export const deleteTournament = async (id: string) => {
  const response = await api.delete<ApiResponse>(`/tournaments/${id}`);
  return response.data;
};

// Submit tournament for approval
export const submitForApproval = async (id: string) => {
  const response = await api.post<ApiResponse>(`/tournaments/${id}/submit`);
  return response.data;
};

// Get tournaments pending approval (faculty only)
export const getPendingApprovals = async () => {
  const response = await api.get<ApiResponse<{ tournaments: Tournament[] }>>(
    '/tournaments/pending/approvals'
  );
  return response.data;
};

// Get my created tournaments (organizer)
export const getMyTournaments = async () => {
  const response = await api.get<ApiResponse<{ tournaments: Tournament[] }>>(
    '/tournaments/organizer/my-tournaments'
  );
  return response.data;
};

// Faculty: Approve tournament
export const approveTournament = async (id: string) => {
  const response = await api.post<ApiResponse>(`/tournaments/${id}/approve`);
  return response.data;
};

// Faculty: Reject tournament
export const rejectTournament = async (id: string, rejectionReason: string) => {
  const response = await api.post<ApiResponse>(`/tournaments/${id}/reject`, {
    rejectionReason,
  });
  return response.data;
};

// Generate bracket for tournament
export const generateBracket = async (id: string) => {
  const response = await api.post<ApiResponse<{ bracket: any }>>(
    `/tournaments/${id}/generate-bracket`
  );
  return response.data;
};

// Reset bracket (faculty/admin only)
export const resetBracket = async (id: string) => {
  const response = await api.post<ApiResponse<{ tournament: Tournament }>>(`/tournaments/${id}/reset-bracket`);
  return response.data;
};

// Update seeds for registered teams
export const updateSeeds = async (id: string, seeds: { teamId: string; seed: number | null }[]) => {
  const response = await api.put<ApiResponse>(`/tournaments/${id}/seeds`, { seeds });
  return response.data;
};

// Start bracket (locks seeding, sets status to ongoing)
export const startBracket = async (id: string) => {
  const response = await api.post<ApiResponse<{ tournament: Tournament }>>(`/tournaments/${id}/start`);
  return response.data;
};

// Report match result
export const reportMatchResult = async (
  tournamentId: string,
  matchId: string,
  winnerId: string,
  scores: [number | null, number | null],
  winType: string
) => {
  const response = await api.post<ApiResponse<{ bracket: any; status: string }>>(
    `/tournaments/${tournamentId}/matches/${matchId}/result`,
    { winnerId, scores, winType }
  );
  return response.data;
};
