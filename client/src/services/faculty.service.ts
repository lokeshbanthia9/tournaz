import api from '../lib/api-client';

export interface OrganizerApplication {
  _id: string;
  fullName: string;
  email: string;
  collegeId: string;
  department: string;
  graduationYear?: number;
  organizerApplication: {
    appliedAt: string;
    status: 'pending' | 'approved' | 'rejected';
    reason: string;
    reviewedBy?: string;
    reviewedAt?: string;
    feedback?: string;
  };
}

export interface VerifyOrganizerPayload {
  status: 'approved' | 'rejected';
  feedback?: string;
}

export interface VerifyOrganizerResponse {
  success: boolean;
  message: string;
  data: {
    _id: string;
    fullName: string;
    email: string;
    collegeId: string;
    primaryRole: string;
    isVerifiedOrganizer: boolean;
    organizerApplication: {
      status: string;
      reviewedBy: string;
      reviewedAt: string;
      feedback?: string;
    };
    newToken?: string;
  };
}

export const facultyService = {
  // Get pending organizer applications
  async getOrganizerApplications(): Promise<{
    success: boolean;
    data: OrganizerApplication[];
    count: number;
  }> {
    try {
      console.log('📡 Fetching organizer applications...');
      const response = await api.get('/faculty/organizer-applications');
      console.log('✅ Applications fetched:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to fetch applications:', {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      throw new Error(
        error.response?.data?.message ||
          'Failed to fetch organizer applications'
      );
    }
  },

  // Update verifyOrganizer function
  async verifyOrganizer(
    userId: string,
    status: 'approved' | 'rejected',
    feedback?: string
  ): Promise<VerifyOrganizerResponse> {
    try {
      console.log('📤 Verifying organizer:', { userId, status, feedback });

      const payload: VerifyOrganizerPayload = { status };
      if (feedback) {
        payload.feedback = feedback;
      }

      const response = await api.put(
        `/faculty/users/${userId}/verify-organizer`,
        payload
      );
      console.log('✅ Verification response:', response.data);

      return response.data;
    } catch (error: any) {
      console.error('❌ Failed to verify organizer:', error);
      throw new Error(
        error.response?.data?.message || 'Failed to process application'
      );
    }
  },

  // Get faculty dashboard data (if you have this endpoint)
  async getFacultyDashboard(): Promise<any> {
    try {
      const response = await api.get('/faculty/dashboard');
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || 'Failed to fetch faculty dashboard'
      );
    }
  },

  // Get pending tournament approvals (if you have this)
  async getPendingTournamentApprovals(): Promise<any> {
    try {
      const response = await api.get('/faculty/tournaments/pending');
      return response.data;
    } catch (error: any) {
      throw new Error(
        error.response?.data?.message || 'Failed to fetch pending tournaments'
      );
    }
  },
};
