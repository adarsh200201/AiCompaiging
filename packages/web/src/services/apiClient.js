import axios from 'axios';
import { useAuthStore } from '../store/authStore';
export const apiClient = axios.create({
    baseURL: '/api/v1',
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
});
export const getApiErrorMessage = (error, fallback = 'An unexpected error occurred') => {
    const axiosError = error;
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
            .map((item) => item.msg || item.message)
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
let failedQueue = [];
const processQueue = (error, token = null) => {
    failedQueue.forEach((prom) => {
        if (error)
            prom.reject(error);
        else
            prom.resolve(token);
    });
    failedQueue = [];
};
apiClient.interceptors.response.use((response) => response, async (error) => {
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
        }
        catch (refreshError) {
            processQueue(refreshError, null);
            await logout();
            return Promise.reject(refreshError);
        }
        finally {
            isRefreshing = false;
        }
    }
    return Promise.reject(error);
});
// Typed API service wrappers
export const campaignsApi = {
    list: (params) => apiClient.get('/campaigns', { params }),
    get: (id) => apiClient.get(`/campaigns/${id}`),
    create: (data) => apiClient.post('/campaigns', data),
    update: (id, data) => apiClient.patch(`/campaigns/${id}`, data),
    delete: (id) => apiClient.delete(`/campaigns/${id}`),
    launch: (id) => apiClient.post(`/campaigns/${id}/launch`),
    pause: (id) => apiClient.post(`/campaigns/${id}/pause`),
    stats: (id) => apiClient.get(`/campaigns/${id}/stats`),
};
export const contactsApi = {
    list: (params) => apiClient.get('/contacts', { params }),
    get: (id) => apiClient.get(`/contacts/${id}`),
    create: (data) => apiClient.post('/contacts', data),
    update: (id, data) => apiClient.patch(`/contacts/${id}`, data),
    delete: (id) => apiClient.delete(`/contacts/${id}`),
    import: (file) => {
        const formData = new FormData();
        formData.append('file', file);
        return apiClient.post('/contacts/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
    },
};
export const templatesApi = {
    list: (type) => apiClient.get('/templates', { params: type ? { type } : undefined }),
    get: (id) => apiClient.get(`/templates/${id}`),
    create: (data) => apiClient.post('/templates', data),
    update: (id, data) => apiClient.patch(`/templates/${id}`, data),
    delete: (id) => apiClient.delete(`/templates/${id}`),
    preview: (id, variables) => apiClient.post(`/templates/${id}/preview`, { variables }),
};
export const analyticsApi = {
    overview: (params) => apiClient.get('/analytics/overview', { params }),
    campaign: (id, granularity) => apiClient.get(`/analytics/campaigns/${id}`, { params: { granularity } }),
    contactGrowth: (period) => apiClient.get('/analytics/contacts/growth', { params: { period } }),
    topCampaigns: (metric, limit) => apiClient.get('/analytics/top-campaigns', { params: { metric, limit } }),
};
