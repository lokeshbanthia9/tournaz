import api from '../lib/api-client';
import { type ApiResponse } from '../types';

export interface OrganizerApplicationData {
  reason: string;
}

export interface OrganizerApplicationResponse {
  success: boolean;
  message: string;
  data: {
    application: {
      appliedAt: string;
      status: 'pending' | 'approved' | 'rejected' | 'cancelled';
      reason: string;
    };
    nextSteps: string;
  };
}

export interface MyApplicationStatus {
  success: boolean;
  data: {
    currentRole: string;
    isVerifiedOrganizer: boolean;
    application: {
      appliedAt?: string;
      status?: string;
      reason?: string;
      reviewedAt?: string;
      feedback?: string;
    } | null;
  };
}

export const organizerService = {
  // Apply to become an organizer
  async applyForOrganizer(
    data: OrganizerApplicationData
  ): Promise<OrganizerApplicationResponse> {
    try {
      const response = await api.post<OrganizerApplicationResponse>(
        '/users/apply-organizer',
        data
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || 'Failed to submit application'
      );
    }
  },

  // Get my application status
  async getMyApplicationStatus(): Promise<MyApplicationStatus> {
    try {
      const response = await api.get<MyApplicationStatus>(
        '/users/my-applications'
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || 'Failed to fetch application status'
      );
    }
  },

  // Cancel application
  async cancelApplication(): Promise<ApiResponse> {
    try {
      const response = await api.delete<ApiResponse>(
        '/users/cancel-application'
      );
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || 'Failed to cancel application'
      );
    }
  },
};
