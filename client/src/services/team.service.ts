import api from '../lib/api-client';
import type { Team, ApiResponse, MyInvitation } from '../types';

export const teamService = {
  createTeam: async (data: any) => {
    const response = await api.post<ApiResponse<{ team: Team }>>('/teams', data);
    return response.data;
  },

  getMyTeams: async () => {
    const response = await api.get<ApiResponse<Team[]>>('/teams/my-teams');
    return response.data;
  },

  getCaptainTeams: async () => {
    const response = await api.get<ApiResponse<Team[]>>('/teams/captain-teams');
    return response.data;
  },

  getTeam: async (id: string) => {
    const response = await api.get<ApiResponse<{ team: Team }>>(`/teams/${id}`);
    return response.data;
  },

  updateTeam: async (id: string, data: any) => {
    const response = await api.put<ApiResponse<{ team: Team }>>(`/teams/${id}`, data);
    return response.data;
  },

  deleteTeam: async (id: string) => {
    const response = await api.delete<ApiResponse>(`/teams/${id}`);
    return response.data;
  },

  removePlayer: async (teamId: string, playerId: string) => {
    const response = await api.delete<ApiResponse>(`/teams/${teamId}/players/${playerId}`);
    return response.data;
  },

  leaveTeam: async (teamId: string) => {
    const response = await api.post<ApiResponse>(`/teams/${teamId}/leave`);
    return response.data;
  },

  transferCaptaincy: async (teamId: string, newCaptainId: string) => {
    const response = await api.put<ApiResponse>(`/teams/${teamId}/transfer-captain`, { newCaptainId });
    return response.data;
  },

  searchTeams: async (params: { name?: string; game?: string; status?: string; department?: string }) => {
    const response = await api.get<ApiResponse<Team[]>>('/teams/search', { params });
    return response.data;
  },

  getTeamsByTournament: async (tournamentId: string) => {
    const response = await api.get<ApiResponse<Team[]>>(`/teams/tournament/${tournamentId}`);
    return response.data;
  },

  // Invitation system
  invitePlayer: async (teamId: string, collegeId: string) => {
    const response = await api.post<ApiResponse>(`/teams/${teamId}/invite`, { collegeId });
    return response.data;
  },

  respondToInvitation: async (teamId: string, action: 'accept' | 'decline') => {
    const response = await api.put<ApiResponse>(`/teams/${teamId}/invitation`, { action });
    return response.data;
  },

  getMyInvitations: async () => {
    const response = await api.get<ApiResponse<MyInvitation[]>>('/teams/my-invitations');
    return response.data;
  },

  // Join request system
  requestToJoin: async (teamId: string, message?: string) => {
    const response = await api.post<ApiResponse>(`/teams/${teamId}/join-request`, { message });
    return response.data;
  },

  respondToJoinRequest: async (teamId: string, requestId: string, action: 'approve' | 'reject') => {
    const response = await api.put<ApiResponse>(`/teams/${teamId}/join-requests/${requestId}`, { action });
    return response.data;
  },

  getJoinRequests: async (teamId: string) => {
    const response = await api.get<ApiResponse<any[]>>(`/teams/${teamId}/join-requests`);
    return response.data;
  },
};
