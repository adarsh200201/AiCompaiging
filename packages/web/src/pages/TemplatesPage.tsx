import { useState } from 'react';
import { Plus, Edit2, Trash2, LayoutTemplate, Eye } from 'lucide-react';
import { useTemplates, useDeleteTemplate } from '../hooks/useTemplates';
import { CreateTemplateModal } from '../components/CreateTemplateModal';
import styles from './CampaignsPage.module.css';

export function TemplatesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Record<string, unknown> | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<Record<string, unknown> | null>(null);
  
  const { data, isLoading } = useTemplates();
  const deleteMutation = useDeleteTemplate();

  const handleEdit = (tmpl: Record<string, unknown>) => {
    setEditingTemplate(tmpl);
    setIsModalOpen(true);
  };

  const handleClose = () => {
    setEditingTemplate(null);
    setIsModalOpen(false);
  };

  return (
    <div className={styles.page}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1>Templates</h1>
          <p className="text-sm text-muted mt-1">{data?.total ?? 0} total templates</p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
          <Plus size={18} /> New Template
        </button>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Template Name</th>
              <th>Type</th>
              <th>Subject</th>
              <th>Last Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 5 }).map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 20, width: '80%' }} /></td>
                  ))}
                </tr>
              ))
            ) : data?.data?.length ? (
              data.data.map((t: Record<string, unknown>) => (
                <tr key={t.id as string}>
                  <td className="font-medium">
                    <div className="flex items-center gap-2">
                       <LayoutTemplate size={16} className="text-muted" />
                      {t.name as string}
                    </div>
                  </td>
                  <td>
                    <span className="badge badge-info">{t.type as string}</span>
                  </td>
                  <td className="text-muted text-sm truncate max-w-[200px]">
                    {t.subject as string || '—'}
                  </td>
                  <td className="text-sm text-muted">
                    {new Date(t.updatedAt as string).toLocaleDateString()}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-sm btn-secondary" onClick={() => setPreviewTemplate(t)}>
                        <Eye size={14} />
                      </button>
                      <button className="btn btn-sm btn-secondary" onClick={() => handleEdit(t)}>
                        <Edit2 size={14} />
                      </button>
                      <button 
                        className="btn btn-sm btn-danger" 
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this template?')) {
                            deleteMutation.mutate(t.id as string);
                          }
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5}>
                  <div className={styles.empty}>
                    <p>No templates found</p>
                    <button className="btn btn-primary btn-sm" onClick={() => setIsModalOpen(true)}>Create your first template</button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <CreateTemplateModal onClose={handleClose} editTemplate={editingTemplate} />
      )}

      {/* Basic Preview Modal */}
      {previewTemplate && (
        <div className={styles.overlay} onClick={() => setPreviewTemplate(null)}>
           <div className={styles.modal} style={{ maxWidth: '600px', cursor: 'default' }} onClick={(e) => e.stopPropagation()}>
              <div className={styles.header}>
                <div className={styles.headerIcon}><Eye size={20} /></div>
                <div>
                  <h2>Preview: {previewTemplate.name as string}</h2>
                  <p>Subject: {previewTemplate.subject as string || 'N/A'}</p>
                </div>
              </div>
              <div className="p-4" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
                <div 
                  className="bg-white text-black p-4 rounded border"
                  dangerouslySetInnerHTML={{ __html: (previewTemplate.htmlContent || previewTemplate.content || '') as string }} 
                />
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
