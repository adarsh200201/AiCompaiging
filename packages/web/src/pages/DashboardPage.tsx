import { useQuery } from '@tanstack/react-query';
import { analyticsApi, campaignsApi } from '../services/apiClient';
import { TrendingUp, Users, Mail, MousePointerClick, Activity, ArrowUpRight } from 'lucide-react';
import styles from './DashboardPage.module.css';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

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
    { label: 'Total Contacts',  value: overview?.totalContacts?.toLocaleString() ?? '—', icon: Users, color: 'accent', delta: '+8%' },
    { label: 'Emails Sent',     value: overview?.totalSent?.toLocaleString() ?? '—', icon: Mail, color: 'purple', delta: '+23%' },
    { label: 'Avg Click Rate',  value: overview ? `${overview.avgClickRate?.toFixed(1)}%` : '—', icon: MousePointerClick, color: 'success', delta: '+5%' },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back. Here's what's happening with your campaigns.</p>
        </div>
        <a href="/campaigns" className={`btn btn-primary ${styles.newBtn}`}>
          + New Campaign
        </a>
      </div>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        {stats.map(({ label, value, icon: Icon, color, delta }) => (
          <div key={label} className="stat-card">
            <div className={styles.statHeader}>
              <div className={`${styles.statIcon} ${styles[color]}`}>
                <Icon size={20} />
              </div>
              <span className={styles.delta}>
                <ArrowUpRight size={12} /> {delta}
              </span>
            </div>
            <div className={styles.statValue}>{value}</div>
            <div className={styles.statLabel}>{label}</div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className={`card ${styles.chartCard}`}>
        <div className={styles.chartHeader}>
          <div>
            <h3>Email Performance</h3>
            <p className="text-sm text-muted">Last 7 days</p>
          </div>
          <div className={styles.legend}>
            <span className={styles.legendItem} data-color="primary">Sent</span>
            <span className={styles.legendItem} data-color="accent">Opened</span>
            <span className={styles.legendItem} data-color="success">Clicked</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={overview?.chartData || []}>
            <defs>
              <linearGradient id="sent" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="opened" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="clicked" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
            <XAxis dataKey="date" stroke="#475569" tick={{ fill: '#475569', fontSize: 12 }} />
            <YAxis stroke="#475569" tick={{ fill: '#475569', fontSize: 12 }} />
            <Tooltip
              contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }}
              labelStyle={{ color: '#94a3b8' }}
            />
            <Area type="monotone" dataKey="sent"    stroke="#6366f1" fill="url(#sent)"    strokeWidth={2} />
            <Area type="monotone" dataKey="opened"  stroke="#06b6d4" fill="url(#opened)"  strokeWidth={2} />
            <Area type="monotone" dataKey="clicked" stroke="#10b981" fill="url(#clicked)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Recent Campaigns */}
      <div className="card">
        <div className={`${styles.chartHeader} mb-4`}>
          <h3>Recent Campaigns</h3>
          <a href="/campaigns" className="text-sm" style={{ color: 'var(--color-primary-light)' }}>
            View all →
          </a>
        </div>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Status</th>
                <th>Sent</th>
                <th>Open Rate</th>
              </tr>
            </thead>
            <tbody>
              {campaigns?.data?.length ? campaigns.data.map((c: Record<string, unknown>) => (
                <tr key={c.id as string}>
                  <td style={{ color: 'var(--color-text-primary)', fontWeight: 500 }}>{c.name as string}</td>
                  <td><span className={`badge badge-${getStatusColor(c.status as string)}`}>{c.status as string}</span></td>
                  <td>{(c.totalSent as number)?.toLocaleString()}</td>
                  <td>{typeof c.openRate === 'number' ? `${c.openRate.toFixed(1)}%` : '—'}</td>
                </tr>
              )) : (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: '40px' }}>No campaigns yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function getStatusColor(status: string) {
  const map: Record<string, string> = {
    draft: 'muted', scheduled: 'info', running: 'success',
    paused: 'warning', completed: 'primary', failed: 'danger',
  };
  return map[status] || 'muted';
}
