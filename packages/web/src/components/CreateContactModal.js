import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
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
export function CreateContactModal({ onClose }) {
    const createContact = useCreateContact();
    const [errorText, setErrorText] = useState('');
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
    });
    const onSubmit = async (data) => {
        try {
            const payload = {
                ...data,
                tags: data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
                source: 'manual',
            };
            await createContact.mutateAsync(payload);
            onClose();
        }
        catch (err) {
            setErrorText(err?.response?.data?.error?.message || 'Failed to create contact');
        }
    };
    return (_jsx("div", { className: styles.overlay, onClick: (e) => e.target === e.currentTarget && onClose(), children: _jsxs("div", { className: styles.modal, children: [_jsxs("div", { className: styles.header, children: [_jsx("div", { className: styles.headerIcon, children: _jsx(UserPlus, { size: 20 }) }), _jsxs("div", { children: [_jsx("h2", { children: "Add Contact" }), _jsx("p", { children: "Manually add a new contact" })] }), _jsx("button", { className: styles.closeBtn, onClick: onClose, "aria-label": "Close", children: _jsx(X, { size: 20 }) })] }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: styles.form, id: "create-contact-form", children: [errorText && _jsx("div", { className: styles.error, style: { paddingBottom: '10px' }, children: errorText }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "contact-email", children: "Email Address *" }), _jsx("input", { id: "contact-email", placeholder: "e.g. user@example.com", ...register('email'), className: errors.email ? styles.inputError : '' }), errors.email && _jsx("span", { className: styles.error, children: errors.email.message })] }), _jsxs("div", { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }, children: [_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "contact-first-name", children: "First Name" }), _jsx("input", { id: "contact-first-name", placeholder: "John", ...register('firstName') })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "contact-last-name", children: "Last Name" }), _jsx("input", { id: "contact-last-name", placeholder: "Doe", ...register('lastName') })] })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "contact-phone", children: "Phone Number" }), _jsx("input", { id: "contact-phone", placeholder: "+1234567890", ...register('phone') })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "contact-tags", children: "Tags (comma separated)" }), _jsx("input", { id: "contact-tags", placeholder: "e.g. VIP, Newsletter, Webinar", ...register('tags') })] }), _jsxs("div", { className: styles.actions, children: [_jsx("button", { type: "button", className: "btn btn-secondary", onClick: onClose, children: "Cancel" }), _jsx("button", { type: "submit", id: "create-contact-submit", className: "btn btn-primary", disabled: createContact.isPending, children: createContact.isPending ? (_jsxs(_Fragment, { children: [_jsx(Loader2, { size: 16, className: "animate-spin" }), " Saving..."] })) : ('Save Contact') })] })] })] }) }));
}
