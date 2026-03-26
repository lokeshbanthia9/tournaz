// /client/src/services/admin.service.ts
import apiClient from '../lib/api-client';
import type { User, UserRole, ApiResponse } from '../types/index';

interface UserFilters {
  search?: string;
  role?: UserRole;
  department?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface UserListResponse {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface RoleStats {
  _id: UserRole;
  count: number;
}

interface DepartmentStats {
  _id: string;
  count: number;
}

interface YearStats {
  _id: number;
  count: number;
}

export interface SystemStatistics {
  totals: {
    users: number;
    activeUsers: number;
    verifiedOrganizers: number;
  };
  roleDistribution: RoleStats[];
  departmentDistribution: DepartmentStats[];
  yearDistribution: YearStats[];
  lastUpdated: Date;
}

class AdminService {
  // Get all users with filters
  async getUsers(filters: UserFilters = {}): Promise<UserListResponse> {
    const params = new URLSearchParams();

    if (filters.search) params.append('search', filters.search);
    if (filters.role) params.append('role', filters.role);
    if (filters.department) params.append('department', filters.department);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

    const queryString = params.toString();
    const url = queryString ? `/admin/users?${queryString}` : '/admin/users';

    const response = await apiClient.get<ApiResponse<UserListResponse>>(url);

    // return response.data.data directly
    return response.data.data!;
  }

  // Search users (quick search)
  async searchUsers(query: string): Promise<User[]> {
    const response = await apiClient.get<ApiResponse<User[]>>(
      `/admin/users/search?query=${encodeURIComponent(query)}`
    );

    // The response.data.data contains the users array
    return response.data.data!;
  }

  // Get user by ID
  async getUserById(userId: string): Promise<User> {
    const response = await apiClient.get<ApiResponse<User>>(
      `/admin/users/${userId}`
    );

    // backend returns: { success: true, data: user }
    return response.data.data!;
  }

  // Update user role
  async updateUserRole(
    userId: string,
    primaryRole: UserRole,
    secondaryRoles: string[] = []
  ): Promise<User> {
    const response = await apiClient.put<ApiResponse<User>>(
      `/admin/users/${userId}/role`,
      { primaryRole, secondaryRoles }
    );

    // backend returns: { success: true, data: user, message: string }
    return response.data.data!;
  }

  // Get system statistics
  async getSystemStatistics(): Promise<SystemStatistics> {
    const response = await apiClient.get<ApiResponse<SystemStatistics>>(
      '/admin/statistics'
    );

    // backend returns: { success: true, data: statistics }
    return response.data.data!;
  }
}

export default new AdminService();
