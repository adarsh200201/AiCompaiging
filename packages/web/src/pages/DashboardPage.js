import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useQuery } from '@tanstack/react-query';
import { analyticsApi, campaignsApi } from '../services/apiClient';
import { Users, Mail, MousePointerClick, Activity, ArrowUpRight } from 'lucide-react';
import styles from './DashboardPage.module.css';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, } from 'recharts';
export function DashboardPage() {
    const { data: overview } = useQuery({
        queryKey: ['analytics', 'overview'],
        queryFn: () => analyticsApi.overview().then((r) => r.data.data),
    });
    const { data: campaigns } = useQuery({
        queryKey: ['campaigns'],
        queryFn: () => campaignsApi.list({ limit: 5 }).then((r) => r.data),
    });
    const stats = [
        { label: 'Total Campaigns', value: overview?.totalCampaigns ?? '—', icon: Activity, color: 'primary', delta: '+12%' },
        { label: 'Total Contacts', value: overview?.totalContacts?.toLocaleString() ?? '—', icon: Users, color: 'accent', delta: '+8%' },
        { label: 'Emails Sent', value: overview?.totalSent?.toLocaleString() ?? '—', icon: Mail, color: 'purple', delta: '+23%' },
        { label: 'Avg Click Rate', value: overview ? `${overview.avgClickRate?.toFixed(1)}%` : '—', icon: MousePointerClick, color: 'success', delta: '+5%' },
    ];
    return (_jsxs("div", { className: styles.page, children: [_jsxs("div", { className: styles.header, children: [_jsxs("div", { children: [_jsx("h1", { children: "Dashboard" }), _jsx("p", { children: "Welcome back. Here's what's happening with your campaigns." })] }), _jsx("a", { href: "/campaigns", className: `btn btn-primary ${styles.newBtn}`, children: "+ New Campaign" })] }), _jsx("div", { className: styles.statsGrid, children: stats.map(({ label, value, icon: Icon, color, delta }) => (_jsxs("div", { className: "stat-card", children: [_jsxs("div", { className: styles.statHeader, children: [_jsx("div", { className: `${styles.statIcon} ${styles[color]}`, children: _jsx(Icon, { size: 20 }) }), _jsxs("span", { className: styles.delta, children: [_jsx(ArrowUpRight, { size: 12 }), " ", delta] })] }), _jsx("div", { className: styles.statValue, children: value }), _jsx("div", { className: styles.statLabel, children: label })] }, label))) }), _jsxs("div", { className: `card ${styles.chartCard}`, children: [_jsxs("div", { className: styles.chartHeader, children: [_jsxs("div", { children: [_jsx("h3", { children: "Email Performance" }), _jsx("p", { className: "text-sm text-muted", children: "Last 7 days" })] }), _jsxs("div", { className: styles.legend, children: [_jsx("span", { className: styles.legendItem, "data-color": "primary", children: "Sent" }), _jsx("span", { className: styles.legendItem, "data-color": "accent", children: "Opened" }), _jsx("span", { className: styles.legendItem, "data-color": "success", children: "Clicked" })] })] }), _jsx(ResponsiveContainer, { width: "100%", height: 280, children: _jsxs(AreaChart, { data: overview?.chartData || [], children: [_jsxs("defs", { children: [_jsxs("linearGradient", { id: "sent", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "5%", stopColor: "#6366f1", stopOpacity: 0.3 }), _jsx("stop", { offset: "95%", stopColor: "#6366f1", stopOpacity: 0 })] }), _jsxs("linearGradient", { id: "opened", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "5%", stopColor: "#06b6d4", stopOpacity: 0.3 }), _jsx("stop", { offset: "95%", stopColor: "#06b6d4", stopOpacity: 0 })] }), _jsxs("linearGradient", { id: "clicked", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "5%", stopColor: "#10b981", stopOpacity: 0.3 }), _jsx("stop", { offset: "95%", stopColor: "#10b981", stopOpacity: 0 })] })] }), _jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "rgba(255,255,255,0.04)" }), _jsx(XAxis, { dataKey: "date", stroke: "#475569", tick: { fill: '#475569', fontSize: 12 } }), _jsx(YAxis, { stroke: "#475569", tick: { fill: '#475569', fontSize: 12 } }), _jsx(Tooltip, { contentStyle: { background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }, labelStyle: { color: '#94a3b8' } }), _jsx(Area, { type: "monotone", dataKey: "sent", stroke: "#6366f1", fill: "url(#sent)", strokeWidth: 2 }), _jsx(Area, { type: "monotone", dataKey: "opened", stroke: "#06b6d4", fill: "url(#opened)", strokeWidth: 2 }), _jsx(Area, { type: "monotone", dataKey: "clicked", stroke: "#10b981", fill: "url(#clicked)", strokeWidth: 2 })] }) })] }), _jsxs("div", { className: "card", children: [_jsxs("div", { className: `${styles.chartHeader} mb-4`, children: [_jsx("h3", { children: "Recent Campaigns" }), _jsx("a", { href: "/campaigns", className: "text-sm", style: { color: 'var(--color-primary-light)' }, children: "View all \u2192" })] }), _jsx("div", { className: "table-container", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Campaign" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "Sent" }), _jsx("th", { children: "Open Rate" })] }) }), _jsx("tbody", { children: campaigns?.data?.length ? campaigns.data.map((c) => (_jsxs("tr", { children: [_jsx("td", { style: { color: 'var(--color-text-primary)', fontWeight: 500 }, children: c.name }), _jsx("td", { children: _jsx("span", { className: `badge badge-${getStatusColor(c.status)}`, children: c.status }) }), _jsx("td", { children: c.totalSent?.toLocaleString() }), _jsx("td", { children: typeof c.openRate === 'number' ? `${c.openRate.toFixed(1)}%` : '—' })] }, c.id))) : (_jsx("tr", { children: _jsx("td", { colSpan: 4, style: { textAlign: 'center', padding: '40px' }, children: "No campaigns yet" }) })) })] }) })] })] }));
}
function getStatusColor(status) {
    const map = {
        draft: 'muted', scheduled: 'info', running: 'success',
        paused: 'warning', completed: 'primary', failed: 'danger',
    };
    return map[status] || 'muted';
}
