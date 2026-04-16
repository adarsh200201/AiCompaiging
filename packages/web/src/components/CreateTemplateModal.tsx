import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Loader2, LayoutTemplate } from 'lucide-react';
import { useCreateTemplate, useUpdateTemplate } from '../hooks/useTemplates';
import styles from './CreateCampaignModal.module.css'; // Reusing modal styles

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.enum(['email', 'sms', 'push']),
  subject: z.string().optional(),
  content: z.string().optional(),
  htmlContent: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface CreateTemplateModalProps {
  onClose: () => void;
  editTemplate?: Record<string, unknown> | null;
}

export function CreateTemplateModal({ onClose, editTemplate }: CreateTemplateModalProps) {
  const createTemplate = useCreateTemplate();
  const updateTemplate = useUpdateTemplate();
  const [errorText, setErrorText] = useState('');
  
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'email' },
  });

  const type = watch('type');

  useEffect(() => {
    if (editTemplate) {
      reset({
        name: editTemplate.name as string,
        type: editTemplate.type as 'email' | 'sms' | 'push',
        subject: editTemplate.subject as string || '',
        content: editTemplate.content as string || '',
        htmlContent: editTemplate.htmlContent as string || '',
      });
    }
  }, [editTemplate, reset]);

  const onSubmit = async (data: FormData) => {
    try {
      if (editTemplate) {
        await updateTemplate.mutateAsync({ id: editTemplate.id as string, data });
      } else {
        await createTemplate.mutateAsync(data);
      }
      onClose();
    } catch (err: any) {
      setErrorText(err?.response?.data?.error?.message || 'Failed to save template');
    }
  };

  const isPending = createTemplate.isPending || updateTemplate.isPending;

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal} style={{ maxWidth: '600px' }}>
        <div className={styles.header}>
          <div className={styles.headerIcon}><LayoutTemplate size={20} /></div>
          <div>
            <h2>{editTemplate ? 'Edit Template' : 'New Template'}</h2>
            <p>Create reusable content for your campaigns</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
          {errorText && <div className={styles.error} style={{ paddingBottom: '10px' }}>{errorText}</div>}
          
          <div className={styles.field}>
            <label htmlFor="template-name">Template Name *</label>
            <input
              id="template-name"
              placeholder="e.g. Welcome Series 1"
              {...register('name')}
              className={errors.name ? styles.inputError : ''}
            />
            {errors.name && <span className={styles.error}>{errors.name.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="template-type">Type *</label>
            <select id="template-type" {...register('type')}>
              <option value="email">📧 Email</option>
              <option value="sms">📱 SMS</option>
              <option value="push">🔔 Push Notification</option>
            </select>
          </div>

          {type === 'email' && (
            <div className={styles.field}>
              <label htmlFor="template-subject">Email Subject</label>
              <input
                id="template-subject"
                placeholder="Hi {{firstName}}, welcome to..."
                {...register('subject')}
              />
            </div>
          )}

          {type === 'email' ? (
            <div className={styles.field}>
              <label htmlFor="template-html">HTML Content</label>
              <textarea
                id="template-html"
                rows={6}
                placeholder="<p>Hello {{firstName}},</p>"
                {...register('htmlContent')}
                style={{ fontFamily: 'monospace', resize: 'vertical' }}
              />
            </div>
          ) : (
            <div className={styles.field}>
              <label htmlFor="template-content">Text Content</label>
              <textarea
                id="template-content"
                rows={4}
                placeholder="Hello {{firstName}}..."
                {...register('content')}
                style={{ resize: 'vertical' }}
              />
            </div>
          )}

          <div className={styles.actions}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isPending}
            >
              {isPending ? (
                <><Loader2 size={16} className="animate-spin" /> Saving...</>
              ) : (
                'Save Template'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
