import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '../services/apiClient';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
const COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#a855f7'];
export function AnalyticsPage() {
    const { data: overview } = useQuery({
        queryKey: ['analytics', 'overview'],
        queryFn: () => analyticsApi.overview().then((r) => r.data.data),
    });
    const { data: topCampaigns } = useQuery({
        queryKey: ['analytics', 'top-campaigns'],
        queryFn: () => analyticsApi.topCampaigns('openRate', 5).then((r) => r.data.data),
    });
    const pieData = overview ? [
        { name: 'Opened', value: overview.totalOpened },
        { name: 'Clicked', value: overview.totalClicked },
        { name: 'Unopened', value: Math.max(0, overview.totalSent - overview.totalOpened) },
    ] : [];
    return (_jsxs("div", { style: { display: 'flex', flexDirection: 'column', gap: 24, animation: 'fadeIn 0.3s ease' }, children: [_jsxs("div", { children: [_jsx("h1", { children: "Analytics" }), _jsx("p", { className: "text-muted mt-1", style: { fontSize: '0.9rem' }, children: "Track your campaign performance across all channels." })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }, children: [_jsxs("div", { className: "card", children: [_jsx("h3", { style: { marginBottom: 20 }, children: "Top Campaigns by Open Rate" }), _jsx(ResponsiveContainer, { width: "100%", height: 260, children: _jsxs(BarChart, { data: topCampaigns || [], children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "rgba(255,255,255,0.04)" }), _jsx(XAxis, { dataKey: "name", stroke: "#475569", tick: { fill: '#475569', fontSize: 12 } }), _jsx(YAxis, { stroke: "#475569", tick: { fill: '#475569', fontSize: 12 }, unit: "%" }), _jsx(Tooltip, { contentStyle: { background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }, formatter: (v) => [`${v.toFixed(1)}%`, 'Open Rate'] }), _jsx(Bar, { dataKey: "openRate", fill: "#6366f1", radius: [4, 4, 0, 0] })] }) })] }), _jsxs("div", { className: "card", style: { display: 'flex', flexDirection: 'column' }, children: [_jsx("h3", { style: { marginBottom: 20 }, children: "Email Engagement Distribution" }), _jsx(ResponsiveContainer, { width: "100%", height: 260, children: _jsxs(PieChart, { children: [_jsx(Pie, { data: pieData, cx: "50%", cy: "50%", innerRadius: 70, outerRadius: 110, dataKey: "value", label: ({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`, children: pieData.map((_, index) => (_jsx(Cell, { fill: COLORS[index % COLORS.length] }, index))) }), _jsx(Tooltip, { contentStyle: { background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 } })] }) })] })] }), _jsxs("div", { className: "card", children: [_jsx("h3", { style: { marginBottom: 20 }, children: "Overview Summary" }), _jsx("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }, children: [
                            { label: 'Total Sent', value: overview?.totalSent?.toLocaleString() ?? '—' },
                            { label: 'Total Opened', value: overview?.totalOpened?.toLocaleString() ?? '—' },
                            { label: 'Avg Open Rate', value: overview ? `${overview.avgOpenRate?.toFixed(1)}%` : '—' },
                            { label: 'Avg Click Rate', value: overview ? `${overview.avgClickRate?.toFixed(1)}%` : '—' },
                        ].map(({ label, value }) => (_jsxs("div", { style: { textAlign: 'center', padding: '20px', background: 'var(--color-surface-2)', borderRadius: 12 }, children: [_jsx("div", { style: { fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text-primary)', fontFamily: 'var(--font-display)' }, children: value }), _jsx("div", { style: { fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 4 }, children: label })] }, label))) })] })] }));
}
