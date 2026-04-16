import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Loader2, Megaphone } from 'lucide-react';
import { useCreateCampaign } from '../hooks/useCampaigns';
import styles from './CreateCampaignModal.module.css';

const schema = z.object({
  name: z.string().min(1, 'Name is required').max(120),
  type: z.enum(['email', 'sms', 'push', 'in_app']),
  description: z.string().optional(),
  scheduledAt: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface CreateCampaignModalProps {
  onClose: () => void;
}

export function CreateCampaignModal({ onClose }: CreateCampaignModalProps) {
  const createCampaign = useCreateCampaign();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { type: 'email' },
  });

  const onSubmit = async (data: FormData) => {
    await createCampaign.mutateAsync({
      ...data,
      scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString() : undefined,
    });
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.headerIcon}><Megaphone size={20} /></div>
          <div>
            <h2>New Campaign</h2>
            <p>Create a new campaign to reach your audience</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} id="create-campaign-form">
          <div className={styles.field}>
            <label htmlFor="campaign-name">Campaign Name *</label>
            <input
              id="campaign-name"
              placeholder="e.g. Black Friday Email Blast"
              {...register('name')}
              className={errors.name ? styles.inputError : ''}
            />
            {errors.name && <span className={styles.error}>{errors.name.message}</span>}
          </div>

          <div className={styles.field}>
            <label htmlFor="campaign-type">Campaign Type *</label>
            <select id="campaign-type" {...register('type')}>
              <option value="email">📧 Email</option>
              <option value="sms">📱 SMS</option>
              <option value="push">🔔 Push Notification</option>
              <option value="in_app">💬 In-App Message</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="campaign-description">Description</label>
            <textarea
              id="campaign-description"
              rows={3}
              placeholder="Optional description of this campaign..."
              {...register('description')}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="campaign-scheduled">Schedule (optional)</label>
            <input
              id="campaign-scheduled"
              type="datetime-local"
              {...register('scheduledAt')}
            />
            <p className={styles.hint}>Leave empty to save as draft and launch manually</p>
          </div>

          <div className={styles.actions}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              id="create-campaign-submit"
              className="btn btn-primary"
              disabled={createCampaign.isPending}
            >
              {createCampaign.isPending ? (
                <><Loader2 size={16} className="animate-spin" /> Creating...</>
              ) : (
                'Create Campaign'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
