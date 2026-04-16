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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, animation: 'fadeIn 0.3s ease' }}>
      <div>
        <h1>Analytics</h1>
        <p className="text-muted mt-1" style={{ fontSize: '0.9rem' }}>Track your campaign performance across all channels.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Top Campaigns Bar Chart */}
        <div className="card">
          <h3 style={{ marginBottom: 20 }}>Top Campaigns by Open Rate</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={topCampaigns || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="name" stroke="#475569" tick={{ fill: '#475569', fontSize: 12 }} />
              <YAxis stroke="#475569" tick={{ fill: '#475569', fontSize: 12 }} unit="%" />
              <Tooltip
                contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }}
                formatter={(v: number) => [`${v.toFixed(1)}%`, 'Open Rate']}
              />
              <Bar dataKey="openRate" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Email Distribution Pie */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: 20 }}>Email Engagement Distribution</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={70} outerRadius={110} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {pieData.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 10 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Summary Table */}
      <div className="card">
        <h3 style={{ marginBottom: 20 }}>Overview Summary</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
          {[
            { label: 'Total Sent', value: overview?.totalSent?.toLocaleString() ?? '—' },
            { label: 'Total Opened', value: overview?.totalOpened?.toLocaleString() ?? '—' },
            { label: 'Avg Open Rate', value: overview ? `${overview.avgOpenRate?.toFixed(1)}%` : '—' },
            { label: 'Avg Click Rate', value: overview ? `${overview.avgClickRate?.toFixed(1)}%` : '—' },
          ].map(({ label, value }) => (
            <div key={label} style={{ textAlign: 'center', padding: '20px', background: 'var(--color-surface-2)', borderRadius: 12 }}>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--color-text-primary)', fontFamily: 'var(--font-display)' }}>{value}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
