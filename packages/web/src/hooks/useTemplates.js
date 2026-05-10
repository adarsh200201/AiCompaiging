import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { templatesApi } from '../services/apiClient';
import toast from 'react-hot-toast';
export function useTemplates(type) {
    return useQuery({
        queryKey: ['templates', type],
        queryFn: () => templatesApi.list(type).then((r) => r.data),
        staleTime: 1000 * 60,
    });
}
export function useTemplate(id) {
    return useQuery({
        queryKey: ['templates', id],
        queryFn: () => templatesApi.get(id).then((r) => r.data.data),
        enabled: Boolean(id),
    });
}
export function useCreateTemplate() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data) => templatesApi.create(data),
        onSuccess: () => {
            toast.success('Template created!');
            qc.invalidateQueries({ queryKey: ['templates'] });
        },
        onError: () => toast.error('Failed to create template'),
    });
}
export function useUpdateTemplate() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }) => templatesApi.update(id, data),
        onSuccess: (_, { id }) => {
            toast.success('Template updated!');
            qc.invalidateQueries({ queryKey: ['templates'] });
            qc.invalidateQueries({ queryKey: ['templates', id] });
        },
        onError: () => toast.error('Failed to update template'),
    });
}
export function useDeleteTemplate() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => templatesApi.delete(id),
        onSuccess: () => {
            toast.success('Template deleted');
            qc.invalidateQueries({ queryKey: ['templates'] });
        },
    });
}
