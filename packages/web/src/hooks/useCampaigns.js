import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { campaignsApi } from '../services/apiClient';
import toast from 'react-hot-toast';
export function useCampaigns(params) {
    return useQuery({
        queryKey: ['campaigns', params],
        queryFn: () => campaignsApi.list(params).then((r) => r.data),
        staleTime: 1000 * 30, // 30s
    });
}
export function useCampaign(id) {
    return useQuery({
        queryKey: ['campaigns', id],
        queryFn: () => campaignsApi.get(id).then((r) => r.data.data),
        enabled: Boolean(id),
    });
}
export function useCampaignStats(id) {
    return useQuery({
        queryKey: ['campaigns', id, 'stats'],
        queryFn: () => campaignsApi.stats(id).then((r) => r.data.data),
        enabled: Boolean(id),
        refetchInterval: 10000, // poll every 10s when campaign is running
    });
}
export function useLaunchCampaign() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => campaignsApi.launch(id),
        onSuccess: (_, id) => {
            toast.success('Campaign launched!');
            qc.invalidateQueries({ queryKey: ['campaigns'] });
            qc.invalidateQueries({ queryKey: ['campaigns', id] });
        },
        onError: (err) => {
            toast.error(err?.response?.data?.error?.message || 'Failed to launch campaign');
        },
    });
}
export function usePauseCampaign() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => campaignsApi.pause(id),
        onSuccess: () => {
            toast.success('Campaign paused');
            qc.invalidateQueries({ queryKey: ['campaigns'] });
        },
    });
}
export function useCreateCampaign() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data) => campaignsApi.create(data),
        onSuccess: () => {
            toast.success('Campaign created!');
            qc.invalidateQueries({ queryKey: ['campaigns'] });
        },
        onError: () => toast.error('Failed to create campaign'),
    });
}
export function useDeleteCampaign() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => campaignsApi.delete(id),
        onSuccess: () => {
            toast.success('Campaign deleted');
            qc.invalidateQueries({ queryKey: ['campaigns'] });
        },
    });
}
