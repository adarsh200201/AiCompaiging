import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import styles from './LoginPage.module.css';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type FormData = z.infer<typeof schema>;

export function LoginPage() {
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await login(data.email, data.password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        ?.response?.data?.error?.message || 'Login failed';
      toast.error(message);
    }
  };

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.title}>Welcome back</h2>
      <p className={styles.subtitle}>Sign in to your account to continue</p>

      <form onSubmit={handleSubmit(onSubmit)} className={styles.form} id="login-form">
        <div className={styles.field}>
          <label htmlFor="login-email">Email address</label>
          <div className={styles.inputWrapper}>
            <Mail size={16} className={styles.inputIcon} />
            <input
              id="login-email"
              type="email"
              placeholder="you@company.com"
              {...register('email')}
              className={errors.email ? styles.inputError : ''}
            />
          </div>
          {errors.email && <span className={styles.error}>{errors.email.message}</span>}
        </div>

        <div className={styles.field}>
          <div className={styles.labelRow}>
            <label htmlFor="login-password">Password</label>
            <a href="#" className={styles.forgotLink}>Forgot password?</a>
          </div>
          <div className={styles.inputWrapper}>
            <Lock size={16} className={styles.inputIcon} />
            <input
              id="login-password"
              type="password"
              placeholder="••••••••"
              {...register('password')}
              className={errors.password ? styles.inputError : ''}
            />
          </div>
          {errors.password && <span className={styles.error}>{errors.password.message}</span>}
        </div>

        <button
          type="submit"
          id="login-submit"
          disabled={isLoading}
          className={`btn btn-primary btn-lg ${styles.submitBtn}`}
        >
          {isLoading ? <Loader2 size={20} className="animate-spin" /> : <><span>Sign in</span> <ArrowRight size={18} /></>}
        </button>
      </form>

      <p className={styles.footer}>
        Don't have an account? <Link to="/register">Create one</Link>
      </p>
    </div>
  );
}
