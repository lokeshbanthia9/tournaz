import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, RegisterFormData } from '../types/index';
import authService from '../services/auth.service';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  register: (userData: RegisterFormData) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  clearError: () => void;
  loadUser: () => Promise<void>;
  refreshToken: () => Promise<void>;
}

const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      register: async (userData: RegisterFormData) => {
        console.log('🟡 Register action started');
        set({ isLoading: true, error: null });
        try {
          const response = await authService.register(userData);

          console.log('🟢 Response data:', response);

          // EXTRACT from data object
          const token = response.data.token;
          const user = response.data.user;

          console.log('🔵 Extracted:', {
            token: token?.length,
            user: user?.email,
          });

          // ⚠️ REMOVED: localStorage.setItem('token', token)
          // Zustand persist will handle storage

          set({
            user: user,
            token: token,
            isAuthenticated: true,
            isLoading: false,
          });

          console.log('✅ Zustand updated:', {
            isAuthenticated: get().isAuthenticated,
            userEmail: get().user?.email,
          });
        } catch (error: any) {
          console.error('🔴 Register error:', error);
          const data = error.response?.data;
          const errorMessage =
            data?.error || data?.message ||
            (data?.details ? data.details.join(', ') : null) ||
            'Registration failed';
          set({ error: errorMessage, isLoading: false });
          throw new Error(errorMessage);
        }
      },

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.login({ email, password });

          const token = response.data.token;
          const user = response.data.user;

          set({
            user: user,
            token: token,
            isAuthenticated: true,
            isLoading: false,
          });

          console.log('✅ Login complete, state updated');
          console.log('Zustand state after login:', get());
        } catch (error: any) {
          const data = error.response?.data;
          const errorMessage = data?.error || data?.message || 'Login failed';
          set({ error: errorMessage, isLoading: false });
          throw new Error(errorMessage);
        }
      },

      adminLogin: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.adminLogin({ email, password });
          const token = response.data.token;
          const user = response.data.user;
          set({ user, token, isAuthenticated: true, isLoading: false });
        } catch (error: any) {
          const data = error.response?.data;
          const errorMessage = data?.error || data?.message || 'Admin login failed';
          set({ error: errorMessage, isLoading: false });
          throw new Error(errorMessage);
        }
      },

      logout: () => {
        authService.logout();
        // ⚠️ REMOVED: localStorage.removeItem('token')
        // Zustand persist will clear on set
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      setUser: (user: User | null) => set({ user }),

      // Add to your Zustand store actions
      refreshToken: async () => {
        try {
          set({ isLoading: true });
          const response = await authService.refreshToken();

          const { token, user } = response.data;

          // Update Zustand state with new token and user
          set({
            user: user,
            token: token,
            isAuthenticated: true,
            isLoading: false,
          });

          console.log(
            '✅ Token refreshed in store. New role:',
            user.primaryRole
          );
        } catch (error: any) {
          console.error('🔴 Token refresh failed:', error);
          set({
            error: error.message || 'Failed to refresh token',
            isLoading: false,
          });
          throw error;
        }
      },
      setToken: (token: string | null) => set({ token }),
      clearError: () => set({ error: null }),

      loadUser: async () => {
        const { token } = get(); // Get token from Zustand state
        if (!token) {
          set({ isAuthenticated: false });
          return;
        }

        set({ isLoading: true });
        try {
          const user = await authService.getCurrentUser();
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch {
          // If token is invalid, clear everything
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: state => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
