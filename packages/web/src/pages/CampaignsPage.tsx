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
    mutationFn: (id: string) => campaignsApi.launch(id),
    onSuccess: () => { toast.success('Campaign launched!'); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
    onError: () => toast.error('Failed to launch campaign'),
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.pause(id),
    onSuccess: () => { toast.success('Campaign paused'); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => campaignsApi.delete(id),
    onSuccess: () => { toast.success('Campaign deleted'); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
  });

  return (
    <div className={styles.page}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1>Campaigns</h1>
          <p className="text-sm text-muted mt-1">{data?.total ?? 0} total campaigns</p>
        </div>
        <button 
          className="btn btn-primary" 
          id="create-campaign-btn"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <Plus size={18} /> New Campaign
        </button>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <div className={styles.searchBox}>
          <Search size={16} className={styles.searchIcon} />
          <input
            id="campaign-search"
            placeholder="Search campaigns..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.filterGroup}>
          <Filter size={16} />
          <select id="status-filter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            {STATUS_OPTIONS.filter(Boolean).map((s) => (
              <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Campaign Name</th>
              <th>Type</th>
              <th>Status</th>
              <th>Recipients</th>
              <th>Open Rate</th>
              <th>Click Rate</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 20, width: '80%' }} /></td>
                  ))}
                </tr>
              ))
            ) : data?.data?.length ? data.data.map((c: Record<string, unknown>) => (
              <tr key={c.id as string}>
                <td>
                  <a href={`/campaigns/${c.id}`} className={styles.campaignName}>{c.name as string}</a>
                  {typeof c.description === 'string' && c.description.length > 0 && (
                    <p className="text-xs text-muted mt-1">{c.description.slice(0, 60)}…</p>
                  )}
                </td>
                <td><span className="badge badge-info">{c.type as string}</span></td>
                <td><span className={`badge badge-${getStatusColor(c.status as string)}`}>{c.status as string}</span></td>
                <td>{(c.totalRecipients as number)?.toLocaleString()}</td>
                <td>{typeof c.openRate === 'number' ? `${(c.openRate as number).toFixed(1)}%` : '—'}</td>
                <td>{typeof c.clickRate === 'number' ? `${(c.clickRate as number).toFixed(1)}%` : '—'}</td>
                <td className="text-sm">{new Date(c.createdAt as string).toLocaleDateString()}</td>
                <td>
                  <div className="flex gap-2">
                    {c.status === 'running' ? (
                      <button className="btn btn-sm btn-secondary" onClick={() => pauseMutation.mutate(c.id as string)}>
                        <Pause size={14} />
                      </button>
                    ) : ['draft', 'paused', 'scheduled'].includes(c.status as string) ? (
                      <button className="btn btn-sm btn-primary" onClick={() => launchMutation.mutate(c.id as string)}>
                        <Play size={14} />
                      </button>
                    ) : null}
                    <a href={`/campaigns/${c.id}`} className="btn btn-sm btn-secondary">
                      <BarChart2 size={14} />
                    </a>
                    <button className="btn btn-sm btn-danger" onClick={() => deleteMutation.mutate(c.id as string)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={8}>
                  <div className={styles.empty}>
                    <p>No campaigns found</p>
                    <button className="btn btn-primary btn-sm">Create your first campaign</button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isCreateModalOpen && (
        <CreateCampaignModal onClose={() => setIsCreateModalOpen(false)} />
      )}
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
