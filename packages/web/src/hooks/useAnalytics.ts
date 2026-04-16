import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../services/apiClient';

export function useAnalyticsOverview(params?: Record<string, unknown>) {
  return useQuery({
    queryKey: ['analytics', 'overview', params],
    queryFn: () => analyticsApi.overview(params).then((r) => r.data.data),
    staleTime: 1000 * 60 * 5, // 5 min
  });
}

export function useCampaignAnalytics(id: string, granularity: 'hour' | 'day' | 'week' = 'day') {
  return useQuery({
    queryKey: ['analytics', 'campaign', id, granularity],
    queryFn: () => analyticsApi.campaign(id, granularity).then((r) => r.data.data),
    enabled: Boolean(id),
    staleTime: 1000 * 60 * 2,
  });
}

export function useContactGrowth(period: '7d' | '30d' | '90d' = '30d') {
  return useQuery({
    queryKey: ['analytics', 'contact-growth', period],
    queryFn: () => analyticsApi.contactGrowth(period).then((r) => r.data.data),
    staleTime: 1000 * 60 * 10,
  });
}

export function useTopCampaigns(metric = 'openRate', limit = 10) {
  return useQuery({
    queryKey: ['analytics', 'top-campaigns', metric, limit],
    queryFn: () => analyticsApi.topCampaigns(metric, limit).then((r) => r.data.data),
    staleTime: 1000 * 60 * 5,
  });
}
