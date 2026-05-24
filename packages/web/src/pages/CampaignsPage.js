import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { campaignsApi } from '../services/apiClient';
import { Plus, Search, Play, Pause, Trash2, BarChart2, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { CreateCampaignModal } from '../components/CreateCampaignModal';
import styles from './CampaignsPage.module.css';
const STATUS_OPTIONS = ['', 'draft', 'scheduled', 'running', 'paused', 'completed', 'failed'];
export function CampaignsPage() {
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({
        queryKey: ['campaigns', search, statusFilter],
        queryFn: () => campaignsApi.list({ search: search || undefined, status: statusFilter || undefined })
            .then((r) => r.data),
    });
    const launchMutation = useMutation({
        mutationFn: (id) => campaignsApi.launch(id),
        onSuccess: () => { toast.success('Campaign launched!'); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
        onError: () => toast.error('Failed to launch campaign'),
    });
    const pauseMutation = useMutation({
        mutationFn: (id) => campaignsApi.pause(id),
        onSuccess: () => { toast.success('Campaign paused'); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
    });
    const deleteMutation = useMutation({
        mutationFn: (id) => campaignsApi.delete(id),
        onSuccess: () => { toast.success('Campaign deleted'); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
    });
    return (_jsxs("div", { className: styles.page, children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsxs("div", { children: [_jsx("h1", { children: "Campaigns" }), _jsxs("p", { className: "text-sm text-muted mt-1", children: [data?.total ?? 0, " total campaigns"] })] }), _jsxs("button", { className: "btn btn-primary", id: "create-campaign-btn", onClick: () => setIsCreateModalOpen(true), children: [_jsx(Plus, { size: 18 }), " New Campaign"] })] }), _jsxs("div", { className: styles.filters, children: [_jsxs("div", { className: styles.searchBox, children: [_jsx(Search, { size: 16, className: styles.searchIcon }), _jsx("input", { id: "campaign-search", placeholder: "Search campaigns...", value: search, onChange: (e) => setSearch(e.target.value) })] }), _jsxs("div", { className: styles.filterGroup, children: [_jsx(Filter, { size: 16 }), _jsxs("select", { id: "status-filter", value: statusFilter, onChange: (e) => setStatusFilter(e.target.value), children: [_jsx("option", { value: "", children: "All Status" }), STATUS_OPTIONS.filter(Boolean).map((s) => (_jsx("option", { value: s, children: s.charAt(0).toUpperCase() + s.slice(1) }, s)))] })] })] }), _jsx("div", { className: "table-container", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Campaign Name" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "Recipients" }), _jsx("th", { children: "Open Rate" }), _jsx("th", { children: "Click Rate" }), _jsx("th", { children: "Created" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: isLoading ? (Array.from({ length: 5 }).map((_, i) => (_jsx("tr", { children: Array.from({ length: 8 }).map((_, j) => (_jsx("td", { children: _jsx("div", { className: "skeleton", style: { height: 20, width: '80%' } }) }, j))) }, i)))) : data?.data?.length ? data.data.map((c) => (_jsxs("tr", { children: [_jsxs("td", { children: [_jsx("a", { href: `/campaigns/${c.id}`, className: styles.campaignName, children: c.name }), typeof c.description === 'string' && c.description.length > 0 && (_jsxs("p", { className: "text-xs text-muted mt-1", children: [c.description.slice(0, 60), "\u2026"] }))] }), _jsx("td", { children: _jsx("span", { className: "badge badge-info", children: c.type }) }), _jsx("td", { children: _jsx("span", { className: `badge badge-${getStatusColor(c.status)}`, children: c.status }) }), _jsx("td", { children: c.totalRecipients?.toLocaleString() }), _jsx("td", { children: typeof c.openRate === 'number' ? `${c.openRate.toFixed(1)}%` : '—' }), _jsx("td", { children: typeof c.clickRate === 'number' ? `${c.clickRate.toFixed(1)}%` : '—' }), _jsx("td", { className: "text-sm", children: new Date(c.createdAt).toLocaleDateString() }), _jsx("td", { children: _jsxs("div", { className: "flex gap-2", children: [c.status === 'running' ? (_jsx("button", { className: "btn btn-sm btn-secondary", onClick: () => pauseMutation.mutate(c.id), children: _jsx(Pause, { size: 14 }) })) : ['draft', 'paused', 'scheduled'].includes(c.status) ? (_jsx("button", { className: "btn btn-sm btn-primary", onClick: () => launchMutation.mutate(c.id), children: _jsx(Play, { size: 14 }) })) : null, _jsx("a", { href: `/campaigns/${c.id}`, className: "btn btn-sm btn-secondary", children: _jsx(BarChart2, { size: 14 }) }), _jsx("button", { className: "btn btn-sm btn-danger", onClick: () => deleteMutation.mutate(c.id), children: _jsx(Trash2, { size: 14 }) })] }) })] }, c.id))) : (_jsx("tr", { children: _jsx("td", { colSpan: 8, children: _jsxs("div", { className: styles.empty, children: [_jsx("p", { children: "No campaigns found" }), _jsx("button", { className: "btn btn-primary btn-sm", children: "Create your first campaign" })] }) }) })) })] }) }), isCreateModalOpen && (_jsx(CreateCampaignModal, { onClose: () => setIsCreateModalOpen(false) }))] }));
}
function getStatusColor(status) {
    const map = {
        draft: 'muted', scheduled: 'info', running: 'success',
        paused: 'warning', completed: 'primary', failed: 'danger',
    };
    return map[status] || 'muted';
}
