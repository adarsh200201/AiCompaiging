import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { getApiErrorMessage } from '../services/apiClient';
import toast from 'react-hot-toast';
import styles from './LoginPage.module.css';
import { Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react';
const schema = z.object({
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
});
export function RegisterPage() {
    const { register: registerUser, isLoading } = useAuthStore();
    const navigate = useNavigate();
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
    });
    const onSubmit = async (data) => {
        try {
            await registerUser(data);
            toast.success('Account created successfully!');
            navigate('/dashboard');
        }
        catch (err) {
            toast.error(getApiErrorMessage(err, 'Registration failed'));
        }
    };
    return (_jsxs("div", { className: styles.wrapper, children: [_jsx("h2", { className: styles.title, children: "Create an account" }), _jsx("p", { className: styles.subtitle, children: "Start managing campaigns in minutes" }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: styles.form, id: "register-form", children: [_jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }, children: [_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "reg-firstname", children: "First name" }), _jsxs("div", { className: styles.inputWrapper, children: [_jsx(User, { size: 16, className: styles.inputIcon }), _jsx("input", { id: "reg-firstname", placeholder: "John", ...register('firstName'), className: errors.firstName ? styles.inputError : '' })] }), errors.firstName && _jsx("span", { className: styles.error, children: errors.firstName.message })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "reg-lastname", children: "Last name" }), _jsx("input", { id: "reg-lastname", placeholder: "Doe", ...register('lastName'), className: errors.lastName ? styles.inputError : '' }), errors.lastName && _jsx("span", { className: styles.error, children: errors.lastName.message })] })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "reg-email", children: "Email address" }), _jsxs("div", { className: styles.inputWrapper, children: [_jsx(Mail, { size: 16, className: styles.inputIcon }), _jsx("input", { id: "reg-email", type: "email", placeholder: "you@company.com", ...register('email'), className: errors.email ? styles.inputError : '' })] }), errors.email && _jsx("span", { className: styles.error, children: errors.email.message })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "reg-password", children: "Password" }), _jsxs("div", { className: styles.inputWrapper, children: [_jsx(Lock, { size: 16, className: styles.inputIcon }), _jsx("input", { id: "reg-password", type: "password", placeholder: "Min 8 characters", ...register('password'), className: errors.password ? styles.inputError : '' })] }), errors.password && _jsx("span", { className: styles.error, children: errors.password.message })] }), _jsx("button", { type: "submit", id: "register-submit", disabled: isLoading, className: `btn btn-primary btn-lg ${styles.submitBtn}`, children: isLoading ? _jsx(Loader2, { size: 20, className: "animate-spin" }) : _jsxs(_Fragment, { children: [_jsx("span", { children: "Create Account" }), " ", _jsx(ArrowRight, { size: 18 })] }) })] }), _jsxs("p", { className: styles.footer, children: ["Already have an account? ", _jsx(Link, { to: "/login", children: "Sign in" })] })] }));
}
