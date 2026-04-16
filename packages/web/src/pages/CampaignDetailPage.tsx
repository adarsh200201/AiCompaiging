import { useParams, useNavigate } from 'react-router-dom';
import { useCampaignAnalytics } from '../hooks/useAnalytics';
import { useLaunchCampaign, usePauseCampaign, useDeleteCampaign } from '../hooks/useCampaigns';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Play, Pause, Trash2, ArrowLeft, Mail, CheckCircle, MousePointerClick, XCircle } from 'lucide-react';
import styles from './DashboardPage.module.css';

export function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const { data, isLoading } = useCampaignAnalytics(id!);
  const launchMutation = useLaunchCampaign();
  const pauseMutation = usePauseCampaign();
  const deleteMutation = useDeleteCampaign();

  if (isLoading) return <div className="p-8">Loading campaign stats...</div>;
  if (!data) return <div className="p-8">Campaign not found</div>;

  const { campaign, metrics, timeSeries } = data;

  const stats = [
    { label: 'Total Sent', value: metrics.sent?.toLocaleString() || '0', icon: Mail, color: 'primary' },
    { label: 'Delivered', value: metrics.delivered?.toLocaleString() || '0', icon: CheckCircle, color: 'success' },
    { label: 'Open Rate', value: `${(metrics.openRate || 0).toFixed(1)}%`, icon: EyeIcon, color: 'accent' },
    { label: 'Click Rate', value: `${(metrics.clickRate || 0).toFixed(1)}%`, icon: MousePointerClick, color: 'success' },
    { label: 'Bounced', value: metrics.bounced?.toLocaleString() || '0', icon: XCircle, color: 'danger' },
  ];

  return (
    <div className={styles.page}>
      <button 
        className="btn btn-secondary mb-6 pl-2" 
        style={{ width: 'fit-content' }}
        onClick={() => navigate('/campaigns')}
      >
        <ArrowLeft size={16} /> Back to Campaigns
      </button>

      <div className={styles.header}>
        <div>
          <div className="flex items-center gap-3">
            <h1>{campaign.name}</h1>
            <span className={`badge badge-${getStatusColor(campaign.status)}`}>{campaign.status}</span>
          </div>
          <p>Campaign Performance Metrics</p>
        </div>
        <div className="flex gap-2">
          {campaign.status === 'running' ? (
            <button className="btn btn-secondary" onClick={() => pauseMutation.mutate(id!)}>
              <Pause size={18} /> Pause
            </button>
          ) : ['draft', 'paused', 'scheduled'].includes(campaign.status) ? (
            <button className="btn btn-primary" onClick={() => launchMutation.mutate(id!)}>
              <Play size={18} /> Launch
            </button>
          ) : null}
          <button 
            className="btn btn-danger" 
            onClick={() => {
              if (confirm('Delete this campaign?')) {
                deleteMutation.mutate(id!, { onSuccess: () => navigate('/campaigns') });
              }
            }}
          >
            <Trash2 size={18} /> Delete
          </button>
        </div>
      </div>

      <div className={styles.statsGrid}>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="stat-card">
            <div className={styles.statHeader}>
              <div className={`${styles.statIcon} ${styles[color]}`}><Icon size={20} /></div>
            </div>
            <div className={styles.statValue}>{value}</div>
            <div className={styles.statLabel}>{label}</div>
          </div>
        ))}
      </div>

      <div className={`card ${styles.chartCard} mt-6`}>
        <div className={styles.chartHeader}>
          <div>
            <h3>Engagement Over Time</h3>
            <p className="text-sm text-muted">Daily performance</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <AreaChart data={timeSeries || []}>
             <defs>
              <linearGradient id="openedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="clickedGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="date" stroke="#475569" tick={{ fill: '#475569', fontSize: 12 }} />
            <YAxis stroke="#475569" tick={{ fill: '#475569', fontSize: 12 }} />
            <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }} />
            <Area type="monotone" dataKey="opened" stroke="#06b6d4" fill="url(#openedGrad)" strokeWidth={2} />
            <Area type="monotone" dataKey="clicked" stroke="#10b981" fill="url(#clickedGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

// Small EyeIcon component inline
function EyeIcon({ size }: { size: number }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function getStatusColor(status: string) {
  const map: Record<string, string> = {
    draft: 'muted', scheduled: 'info', running: 'success',
    paused: 'warning', completed: 'primary', failed: 'danger',
  };
  return map[status] || 'muted';
}
