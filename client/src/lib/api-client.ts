// lib/api-client.ts or lib/api.ts
import axios from 'axios';
import useAuthStore from '../store/authStore';

const api = axios.create({
  baseURL: 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  config => {
    // Get token from Zustand store
    const token = useAuthStore.getState().token;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('✅ API Request with token:', token.substring(0, 20) + '...');
    } else {
      console.warn('⚠️ No token found for API request');
    }

    return config;
  },
  error => Promise.reject(error)
);

export default api;
