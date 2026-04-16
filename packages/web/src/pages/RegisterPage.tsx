import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import styles from './LoginPage.module.css';
import { Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type FormData = z.infer<typeof schema>;

export function RegisterPage() {
  const { register: registerUser, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await registerUser(data);
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message || 'Registration failed';
      toast.error(message);
    }
  };

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.title}>Create an account</h2>
      <p className={styles.subtitle}>Start managing campaigns in minutes</p>

      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} id="register-form">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className={styles.field}>
            <label htmlFor="reg-firstname">First name</label>
            <div className={styles.inputWrapper}>
              <User size={16} className={styles.inputIcon} />
              <input id="reg-firstname" placeholder="John" {...register('firstName')} className={errors.firstName ? styles.inputError : ''} />
            </div>
            {errors.firstName && <span className={styles.error}>{errors.firstName.message}</span>}
          </div>
          <div className={styles.field}>
            <label htmlFor="reg-lastname">Last name</label>
            <input id="reg-lastname" placeholder="Doe" {...register('lastName')} className={errors.lastName ? styles.inputError : ''} />
            {errors.lastName && <span className={styles.error}>{errors.lastName.message}</span>}
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="reg-email">Email address</label>
          <div className={styles.inputWrapper}>
            <Mail size={16} className={styles.inputIcon} />
            <input id="reg-email" type="email" placeholder="you@company.com" {...register('email')} className={errors.email ? styles.inputError : ''} />
          </div>
          {errors.email && <span className={styles.error}>{errors.email.message}</span>}
        </div>

        <div className={styles.field}>
          <label htmlFor="reg-password">Password</label>
          <div className={styles.inputWrapper}>
            <Lock size={16} className={styles.inputIcon} />
            <input id="reg-password" type="password" placeholder="Min 8 characters" {...register('password')} className={errors.password ? styles.inputError : ''} />
          </div>
          {errors.password && <span className={styles.error}>{errors.password.message}</span>}
        </div>

        <button type="submit" id="register-submit" disabled={isLoading} className={`btn btn-primary btn-lg ${styles.submitBtn}`}>
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : <><span>Create Account</span> <ArrowRight size={18} /></>}
        </button>
      </form>

      <p className={styles.footer}>
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </div>
  );
}
