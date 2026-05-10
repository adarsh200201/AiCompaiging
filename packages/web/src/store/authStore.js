import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { apiClient } from '../services/apiClient';
export const useAuthStore = create()(persist((set, get) => ({
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: false,
    login: async (email, password) => {
        set({ isLoading: true });
        try {
            const res = await apiClient.post('/auth/login', { email, password });
            const { user, tokens } = res.data.data;
            set({
                user,
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                isAuthenticated: true,
            });
        }
        finally {
            set({ isLoading: false });
        }
    },
    register: async (data) => {
        set({ isLoading: true });
        try {
            const res = await apiClient.post('/auth/register', data);
            const { user, tokens } = res.data.data;
            set({
                user,
                accessToken: tokens.accessToken,
                refreshToken: tokens.refreshToken,
                isAuthenticated: true,
            });
        }
        finally {
            set({ isLoading: false });
        }
    },
    logout: async () => {
        try {
            await apiClient.post('/auth/logout');
        }
        catch {
            // Still clear local state even if API call fails
        }
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
    },
    setTokens: (accessToken, refreshToken) => {
        set({ accessToken, refreshToken });
    },
    setUser: (user) => {
        set({ user });
    },
}), {
    name: 'campaign-auth',
    storage: createJSONStorage(() => localStorage),
    partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
    }),
}));
