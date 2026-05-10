import axios from 'axios';
import { useAuthStore } from '../store/authStore';

export const apiClient = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

export const getApiErrorMessage = (error: unknown, fallback = 'An unexpected error occurred') => {
  const axiosError = error as { response?: { data?: any }; message?: string };
  const data = axiosError.response?.data;

  if (!data) {
    return axiosError.message || fallback;
  }

  if (typeof data.error?.message === 'string') {
    return data.error.message;
  }

  if (typeof data.message === 'string') {
    return data.message;
  }

  if (Array.isArray(data.errors)) {
    return data.errors
      .map((item: any) => item.msg || item.message)
      .filter(Boolean)
      .join(', ') || fallback;
  }

  return axiosError.message || fallback;
};

// Request interceptor: attach access token
apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401 with token refresh
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token!);
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const { refreshToken, setTokens, logout } = useAuthStore.getState();

      if (!refreshToken) {
        await logout();
        return Promise.reject(error);
      }

      try {
        const res = await axios.post('/api/v1/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefresh } = res.data.data;
        setTokens(accessToken, newRefresh);
        processQueue(null, accessToken);
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        await logout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  },
);

// Typed API service wrappers
export const campaignsApi = {
  list: (params?: Record<string, unknown>) => apiClient.get('/campaigns', { params }),
  get: (id: string) => apiClient.get(`/campaigns/${id}`),
  create: (data: Record<string, unknown>) => apiClient.post('/campaigns', data),
  update: (id: string, data: Record<string, unknown>) => apiClient.patch(`/campaigns/${id}`, data),
  delete: (id: string) => apiClient.delete(`/campaigns/${id}`),
  launch: (id: string) => apiClient.post(`/campaigns/${id}/launch`),
  pause: (id: string) => apiClient.post(`/campaigns/${id}/pause`),
  stats: (id: string) => apiClient.get(`/campaigns/${id}/stats`),
};

export const contactsApi = {
  list: (params?: Record<string, unknown>) => apiClient.get('/contacts', { params }),
  get: (id: string) => apiClient.get(`/contacts/${id}`),
  create: (data: Record<string, unknown>) => apiClient.post('/contacts', data),
  update: (id: string, data: Record<string, unknown>) => apiClient.patch(`/contacts/${id}`, data),
  delete: (id: string) => apiClient.delete(`/contacts/${id}`),
  import: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/contacts/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};

export const templatesApi = {
  list: (type?: string) => apiClient.get('/templates', { params: type ? { type } : undefined }),
  get: (id: string) => apiClient.get(`/templates/${id}`),
  create: (data: Record<string, unknown>) => apiClient.post('/templates', data),
  update: (id: string, data: Record<string, unknown>) => apiClient.patch(`/templates/${id}`, data),
  delete: (id: string) => apiClient.delete(`/templates/${id}`),
  preview: (id: string, variables: Record<string, string>) => apiClient.post(`/templates/${id}/preview`, { variables }),
};

export const analyticsApi = {
  overview: (params?: Record<string, unknown>) => apiClient.get('/analytics/overview', { params }),
  campaign: (id: string, granularity?: string) => apiClient.get(`/analytics/campaigns/${id}`, { params: { granularity } }),
  contactGrowth: (period?: string) => apiClient.get('/analytics/contacts/growth', { params: { period } }),
  topCampaigns: (metric?: string, limit?: number) => apiClient.get('/analytics/top-campaigns', { params: { metric, limit } }),
};
