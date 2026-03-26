import apiClient from '../lib/api-client';
import type {
  User,
  LoginCredentials,
  RegisterFormData,
  AuthResponse,
} from '../types/index';
import { prepareRegistrationData } from '../utils/mappers';

class AuthService {
  // Register new user
  async register(userData: RegisterFormData): Promise<AuthResponse> {
    const backendData = prepareRegistrationData(userData);

    try {
      const response = await apiClient.post<AuthResponse>(
        '/auth/register',
        backendData
      );
      console.log('Backend response structure:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('API Error:', error.response?.data);
      throw error;
    }
  }

  // Login user
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(
      '/auth/login',
      credentials
    );
    return response.data;
  }

  // Get current user
  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<{ success: boolean; user: User }>(
      '/auth/me'
    );
    return response.data.user;
  }

  // Logout
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    }
  }

  // Check token validity
  async checkAuth(): Promise<boolean> {
    try {
      const response = await apiClient.get<{ success: boolean }>('/auth/check');
      return response.data.success;
    } catch {
      return false;
    }
  }

  // Admin login — hits /auth/admin/login, only admits admin role accounts
  async adminLogin(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/admin/login', credentials);
    return response.data;
  }

  // Admin register — requires adminSecret in body
  async adminRegister(data: {
    email: string;
    password: string;
    collegeId: string;
    fullName: string;
    department: string;
    adminSecret: string;
  }): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>('/auth/admin/register', data);
    return response.data;
  }

  async updateProfile(data: {
    fullName?: string;
    phoneNumber?: string;
    department?: string;
    graduationYear?: number;
    facultyDepartment?: string;
    clubAssociation?: string;
    isAvailableForSoloMatch?: boolean;
  }): Promise<{ success: boolean; data: { user: User } }> {
    const response = await apiClient.put('/auth/profile', data);
    return response.data;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.put('/auth/password', { currentPassword, newPassword });
    return response.data;
  }

  async refreshToken(): Promise<{
    success: boolean;
    message: string;
    data: {
      token: string;
      user: User;
    };
  }> {
    try {
      console.log('🔄 Refreshing token...');
      const response = await apiClient.post('/auth/refresh-token');
      console.log('✅ Token refreshed:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Token refresh failed:', error);
      throw new Error(
        error.response?.data?.message || 'Failed to refresh token'
      );
    }
  }
}

export default new AuthService();
