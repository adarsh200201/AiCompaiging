import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { getApiErrorMessage } from '../services/apiClient';
import toast from 'react-hot-toast';
import styles from './LoginPage.module.css';
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react';
const schema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});
export function LoginPage() {
    const { login, isLoading } = useAuthStore();
    const navigate = useNavigate();
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
    });
    const onSubmit = async (data) => {
        try {
            await login(data.email, data.password);
            toast.success('Welcome back!');
            navigate('/dashboard');
        }
        catch (err) {
            toast.error(getApiErrorMessage(err, 'Login failed'));
        }
    };
    return (_jsxs("div", { className: styles.wrapper, children: [_jsx("h2", { className: styles.title, children: "Welcome back" }), _jsx("p", { className: styles.subtitle, children: "Sign in to your account to continue" }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: styles.form, id: "login-form", children: [_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "login-email", children: "Email address" }), _jsxs("div", { className: styles.inputWrapper, children: [_jsx(Mail, { size: 16, className: styles.inputIcon }), _jsx("input", { id: "login-email", type: "email", placeholder: "you@company.com", ...register('email'), className: errors.email ? styles.inputError : '' })] }), errors.email && _jsx("span", { className: styles.error, children: errors.email.message })] }), _jsxs("div", { className: styles.field, children: [_jsxs("div", { className: styles.labelRow, children: [_jsx("label", { htmlFor: "login-password", children: "Password" }), _jsx("a", { href: "#", className: styles.forgotLink, children: "Forgot password?" })] }), _jsxs("div", { className: styles.inputWrapper, children: [_jsx(Lock, { size: 16, className: styles.inputIcon }), _jsx("input", { id: "login-password", type: "password", placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022", ...register('password'), className: errors.password ? styles.inputError : '' })] }), errors.password && _jsx("span", { className: styles.error, children: errors.password.message })] }), _jsx("button", { type: "submit", id: "login-submit", disabled: isLoading, className: `btn btn-primary btn-lg ${styles.submitBtn}`, children: isLoading ? _jsx(Loader2, { size: 20, className: "animate-spin" }) : _jsxs(_Fragment, { children: [_jsx("span", { children: "Sign in" }), " ", _jsx(ArrowRight, { size: 18 })] }) })] }), _jsxs("p", { className: styles.footer, children: ["Don't have an account? ", _jsx(Link, { to: "/register", children: "Create one" })] })] }));
}
