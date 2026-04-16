import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactsApi } from '../services/apiClient';
import { UserPlus, Upload, Trash2, Search, Mail, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { CreateContactModal } from '../components/CreateContactModal';
import styles from './ContactsPage.module.css';

export function ContactsPage() {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['contacts', search],
    queryFn: () => contactsApi.list({ search: search || undefined }).then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => contactsApi.delete(id),
    onSuccess: () => { toast.success('Contact deleted'); qc.invalidateQueries({ queryKey: ['contacts'] }); },
  });

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await contactsApi.import(file);
      toast.success(`Imported ${res.data.data.imported} contacts`);
      qc.invalidateQueries({ queryKey: ['contacts'] });
    } catch {
      toast.error('Import failed');
    }
  };

  return (
    <div className={styles.page}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1>Contacts</h1>
          <p className="text-sm text-muted mt-1">{data?.total ?? 0} contacts</p>
        </div>
        <div className="flex gap-3">
          <label className="btn btn-secondary" id="import-contacts-btn">
            <Upload size={18} /> Import CSV
            <input type="file" accept=".csv" className={styles.fileInput} onChange={handleImport} />
          </label>
          <button 
            className="btn btn-primary" 
            id="add-contact-btn"
            onClick={() => setIsModalOpen(true)}
          >
            <UserPlus size={18} /> Add Contact
          </button>
        </div>
      </div>

      {/* Search */}
      <div className={styles.searchBox}>
        <Search size={16} className={styles.searchIcon} />
        <input
          id="contact-search"
          placeholder="Search by name, email, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Contact</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Tags</th>
              <th>Status</th>
              <th>Source</th>
              <th>Added</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 8 }).map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 18, width: '70%', borderRadius: 4 }} /></td>
                  ))}
                </tr>
              ))
            ) : data?.data?.length ? data.data.map((c: Record<string, unknown>) => (
              <tr key={c.id as string}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className={styles.avatar}>
                      {((c.firstName as string)?.[0] || (c.email as string)[0]).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>
                        {c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : '—'}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <a href={`mailto:${c.email}`} className="flex items-center gap-1 text-sm" style={{ color: 'var(--color-text-secondary)' }}>
                    <Mail size={13} /> {c.email as string}
                  </a>
                </td>
                <td className="text-sm">
                  {c.phone ? <span className="flex items-center gap-1"><Phone size={13} />{c.phone as string}</span> : '—'}
                </td>
                <td>
                  <div className="flex gap-1" style={{ flexWrap: 'wrap' }}>
                    {((c.tags as string[]) || []).slice(0, 2).map((tag) => (
                      <span key={tag} className="badge badge-muted">{tag}</span>
                    ))}
                  </div>
                </td>
                <td><span className={`badge badge-${(c.status as string) === 'active' ? 'success' : 'danger'}`}>{c.status as string}</span></td>
                <td className="text-sm text-muted">{c.source as string || '—'}</td>
                <td className="text-sm">{new Date(c.createdAt as string).toLocaleDateString()}</td>
                <td>
                  <button className="btn btn-sm btn-danger" onClick={() => deleteMutation.mutate(c.id as string)}>
                    <Trash2 size={14} />
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '60px', color: 'var(--color-text-muted)' }}>
                  No contacts yet. Import a CSV or add manually.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <CreateContactModal onClose={() => setIsModalOpen(false)} />
      )}
    </div>
  );
}
