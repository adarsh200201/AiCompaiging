import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Loader2, UserPlus } from 'lucide-react';
import { useCreateContact } from '../hooks/useContacts';
import styles from './CreateCampaignModal.module.css'; // Reusing modal styles

const schema = z.object({
  email: z.string().email('Valid email is required'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  tags: z.string().optional().describe('Comma separated tags'),
});

type FormData = z.infer<typeof schema>;

interface CreateContactModalProps {
  onClose: () => void;
}

export function CreateContactModal({ onClose }: CreateContactModalProps) {
  const createContact = useCreateContact();
  const [errorText, setErrorText] = useState('');
  
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      const payload = {
        ...data,
        tags: data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
        source: 'manual',
      };
      await createContact.mutateAsync(payload);
      onClose();
    } catch (err: any) {
      setErrorText(err?.response?.data?.error?.message || 'Failed to create contact');
    }
  };

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <div className={styles.headerIcon}><UserPlus size={20} /></div>
          <div>
            <h2>Add Contact</h2>
            <p>Manually add a new contact</p>
          </div>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className={styles.form} id="create-contact-form">
          {errorText && <div className={styles.error} style={{ paddingBottom: '10px' }}>{errorText}</div>}
          
          <div className={styles.field}>
            <label htmlFor="contact-email">Email Address *</label>
            <input
              id="contact-email"
              placeholder="e.g. user@example.com"
              {...register('email')}
              className={errors.email ? styles.inputError : ''}
            />
            {errors.email && <span className={styles.error}>{errors.email.message}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className={styles.field}>
              <label htmlFor="contact-first-name">First Name</label>
              <input
                id="contact-first-name"
                placeholder="John"
                {...register('firstName')}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="contact-last-name">Last Name</label>
              <input
                id="contact-last-name"
                placeholder="Doe"
                {...register('lastName')}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="contact-phone">Phone Number</label>
            <input
              id="contact-phone"
              placeholder="+1234567890"
              {...register('phone')}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="contact-tags">Tags (comma separated)</label>
            <input
              id="contact-tags"
              placeholder="e.g. VIP, Newsletter, Webinar"
              {...register('tags')}
            />
          </div>

          <div className={styles.actions}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              id="create-contact-submit"
              className="btn btn-primary"
              disabled={createContact.isPending}
            >
              {createContact.isPending ? (
                <><Loader2 size={16} className="animate-spin" /> Saving...</>
              ) : (
                'Save Contact'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
