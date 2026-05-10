import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactsApi } from '../services/apiClient';
import toast from 'react-hot-toast';
export function useContacts(params) {
    return useQuery({
        queryKey: ['contacts', params],
        queryFn: () => contactsApi.list(params).then((r) => r.data),
        staleTime: 1000 * 60, // 1 min
    });
}
export function useContact(id) {
    return useQuery({
        queryKey: ['contacts', id],
        queryFn: () => contactsApi.get(id).then((r) => r.data.data),
        enabled: Boolean(id),
    });
}
export function useCreateContact() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data) => contactsApi.create(data),
        onSuccess: () => {
            toast.success('Contact added!');
            qc.invalidateQueries({ queryKey: ['contacts'] });
        },
        onError: (err) => {
            toast.error(err?.response?.data?.error?.message || 'Failed to add contact');
        },
    });
}
export function useDeleteContact() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (id) => contactsApi.delete(id),
        onSuccess: () => {
            toast.success('Contact deleted');
            qc.invalidateQueries({ queryKey: ['contacts'] });
        },
    });
}
export function useImportContacts() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (file) => contactsApi.import(file),
        onSuccess: (res) => {
            const { imported, failed } = res.data.data;
            toast.success(`Imported ${imported} contacts${failed ? ` (${failed} skipped)` : ''}`);
            qc.invalidateQueries({ queryKey: ['contacts'] });
        },
        onError: () => toast.error('Import failed — check CSV format'),
    });
}
