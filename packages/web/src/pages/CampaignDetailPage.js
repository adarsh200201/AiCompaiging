import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useParams, useNavigate } from 'react-router-dom';
import { useCampaignAnalytics } from '../hooks/useAnalytics';
import { useLaunchCampaign, usePauseCampaign, useDeleteCampaign } from '../hooks/useCampaigns';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Play, Pause, Trash2, ArrowLeft, Mail, CheckCircle, MousePointerClick, XCircle } from 'lucide-react';
import styles from './DashboardPage.module.css';
export function CampaignDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data, isLoading } = useCampaignAnalytics(id);
    const launchMutation = useLaunchCampaign();
    const pauseMutation = usePauseCampaign();
    const deleteMutation = useDeleteCampaign();
    if (isLoading)
        return _jsx("div", { className: "p-8", children: "Loading campaign stats..." });
    if (!data)
        return _jsx("div", { className: "p-8", children: "Campaign not found" });
    const { campaign, metrics, timeSeries } = data;
    const stats = [
        { label: 'Total Sent', value: metrics.sent?.toLocaleString() || '0', icon: Mail, color: 'primary' },
        { label: 'Delivered', value: metrics.delivered?.toLocaleString() || '0', icon: CheckCircle, color: 'success' },
        { label: 'Open Rate', value: `${(metrics.openRate || 0).toFixed(1)}%`, icon: EyeIcon, color: 'accent' },
        { label: 'Click Rate', value: `${(metrics.clickRate || 0).toFixed(1)}%`, icon: MousePointerClick, color: 'success' },
        { label: 'Bounced', value: metrics.bounced?.toLocaleString() || '0', icon: XCircle, color: 'danger' },
    ];
    return (_jsxs("div", { className: styles.page, children: [_jsxs("button", { className: "btn btn-secondary mb-6 pl-2", style: { width: 'fit-content' }, onClick: () => navigate('/campaigns'), children: [_jsx(ArrowLeft, { size: 16 }), " Back to Campaigns"] }), _jsxs("div", { className: styles.header, children: [_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("h1", { children: campaign.name }), _jsx("span", { className: `badge badge-${getStatusColor(campaign.status)}`, children: campaign.status })] }), _jsx("p", { children: "Campaign Performance Metrics" })] }), _jsxs("div", { className: "flex gap-2", children: [campaign.status === 'running' ? (_jsxs("button", { className: "btn btn-secondary", onClick: () => pauseMutation.mutate(id), children: [_jsx(Pause, { size: 18 }), " Pause"] })) : ['draft', 'paused', 'scheduled'].includes(campaign.status) ? (_jsxs("button", { className: "btn btn-primary", onClick: () => launchMutation.mutate(id), children: [_jsx(Play, { size: 18 }), " Launch"] })) : null, _jsxs("button", { className: "btn btn-danger", onClick: () => {
                                    if (confirm('Delete this campaign?')) {
                                        deleteMutation.mutate(id, { onSuccess: () => navigate('/campaigns') });
                                    }
                                }, children: [_jsx(Trash2, { size: 18 }), " Delete"] })] })] }), _jsx("div", { className: styles.statsGrid, children: stats.map(({ label, value, icon: Icon, color }) => (_jsxs("div", { className: "stat-card", children: [_jsx("div", { className: styles.statHeader, children: _jsx("div", { className: `${styles.statIcon} ${styles[color]}`, children: _jsx(Icon, { size: 20 }) }) }), _jsx("div", { className: styles.statValue, children: value }), _jsx("div", { className: styles.statLabel, children: label })] }, label))) }), _jsxs("div", { className: `card ${styles.chartCard} mt-6`, children: [_jsx("div", { className: styles.chartHeader, children: _jsxs("div", { children: [_jsx("h3", { children: "Engagement Over Time" }), _jsx("p", { className: "text-sm text-muted", children: "Daily performance" })] }) }), _jsx(ResponsiveContainer, { width: "100%", height: 320, children: _jsxs(AreaChart, { data: timeSeries || [], children: [_jsxs("defs", { children: [_jsxs("linearGradient", { id: "openedGrad", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "5%", stopColor: "#06b6d4", stopOpacity: 0.3 }), _jsx("stop", { offset: "95%", stopColor: "#06b6d4", stopOpacity: 0 })] }), _jsxs("linearGradient", { id: "clickedGrad", x1: "0", y1: "0", x2: "0", y2: "1", children: [_jsx("stop", { offset: "5%", stopColor: "#10b981", stopOpacity: 0.3 }), _jsx("stop", { offset: "95%", stopColor: "#10b981", stopOpacity: 0 })] })] }), _jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: "rgba(255,255,255,0.04)" }), _jsx(XAxis, { dataKey: "date", stroke: "#475569", tick: { fill: '#475569', fontSize: 12 } }), _jsx(YAxis, { stroke: "#475569", tick: { fill: '#475569', fontSize: 12 } }), _jsx(Tooltip, { contentStyle: { background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 } }), _jsx(Area, { type: "monotone", dataKey: "opened", stroke: "#06b6d4", fill: "url(#openedGrad)", strokeWidth: 2 }), _jsx(Area, { type: "monotone", dataKey: "clicked", stroke: "#10b981", fill: "url(#clickedGrad)", strokeWidth: 2 })] }) })] })] }));
}
// Small EyeIcon component inline
function EyeIcon({ size }) {
    return (_jsxs("svg", { xmlns: "http://www.w3.org/2000/svg", width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" }), _jsx("circle", { cx: "12", cy: "12", r: "3" })] }));
}
function getStatusColor(status) {
    const map = {
        draft: 'muted', scheduled: 'info', running: 'success',
        paused: 'warning', completed: 'primary', failed: 'danger',
    };
    return map[status] || 'muted';
}
