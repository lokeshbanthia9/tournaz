// client/src/services/tournamentRegistrationService.ts
import api from '../lib/api-client';
import type { ApiResponse } from '../types';

export const tournamentRegistrationService = {
  // Register team for tournament
  registerTeam: async (tournamentId: string, teamId: string) => {
    console.log(
      `📤 Calling: POST /api/tournaments/${tournamentId}/register-team`,
      { teamId }
    );
    try {
      const response = await api.post<ApiResponse>(
        `/tournaments/${tournamentId}/register-team`,
        { teamId }
      );
      console.log('📥 Response:', response);
      return response.data;
    } catch (error) {
      console.error('❌ Error registering team:', error);
      throw error;
    }
  },

  // Register solo player for tournament
  registerSolo: async (tournamentId: string) => {
    console.log(
      `📤 Calling: POST /api/tournaments/${tournamentId}/register-solo`
    );
    try {
      const response = await api.post<ApiResponse>(
        `/tournaments/${tournamentId}/register-solo`
      );
      console.log('📥 Response:', response);
      return response.data;
    } catch (error) {
      console.error('❌ Error registering solo:', error);
      throw error;
    }
  },

  // Check user's registration status
  getRegistrationStatus: async (tournamentId: string) => {
    console.log(
      `📤 Calling: GET /api/tournaments/${tournamentId}/my-registration`
    );
    try {
      const response = await api.get<ApiResponse>(
        `/tournaments/${tournamentId}/my-registration`
      );
      console.log('📥 Response:', response);
      return response.data;
    } catch (error) {
      console.error('❌ Error getting registration status:', error);
      throw error;
    }
  },

  // Approve team registration
  approveTeamRegistration: async (tournamentId: string, teamId: string) => {
    console.log(
      `📤 Calling: PUT /api/tournaments/${tournamentId}/approve-team/${teamId}`
    );
    try {
      const response = await api.put<ApiResponse>(
        `/tournaments/${tournamentId}/approve-team/${teamId}`
      );
      console.log('✅ Approve response:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error approving team:', error);
      throw error;
    }
  },

  // Reject team registration
  rejectTeamRegistration: async (
    tournamentId: string,
    teamId: string,
    reason: string
  ) => {
    console.log(
      `📤 Calling: PUT /api/tournaments/${tournamentId}/reject-team/${teamId}`
    );
    try {
      const response = await api.put<ApiResponse>(
        `/tournaments/${tournamentId}/reject-team/${teamId}`,
        { reason }
      );
      console.log('✅ Reject response:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Error rejecting team:', error);
      throw error;
    }
  },
};
