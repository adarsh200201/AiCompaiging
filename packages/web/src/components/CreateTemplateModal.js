import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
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
export function CreateTemplateModal({ onClose, editTemplate }) {
    const createTemplate = useCreateTemplate();
    const updateTemplate = useUpdateTemplate();
    const [errorText, setErrorText] = useState('');
    const { register, handleSubmit, watch, reset, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { type: 'email' },
    });
    const type = watch('type');
    useEffect(() => {
        if (editTemplate) {
            reset({
                name: editTemplate.name,
                type: editTemplate.type,
                subject: editTemplate.subject || '',
                content: editTemplate.content || '',
                htmlContent: editTemplate.htmlContent || '',
            });
        }
    }, [editTemplate, reset]);
    const onSubmit = async (data) => {
        try {
            if (editTemplate) {
                await updateTemplate.mutateAsync({ id: editTemplate.id, data });
            }
            else {
                await createTemplate.mutateAsync(data);
            }
            onClose();
        }
        catch (err) {
            setErrorText(err?.response?.data?.error?.message || 'Failed to save template');
        }
    };
    const isPending = createTemplate.isPending || updateTemplate.isPending;
    return (_jsx("div", { className: styles.overlay, onClick: (e) => e.target === e.currentTarget && onClose(), children: _jsxs("div", { className: styles.modal, style: { maxWidth: '600px' }, children: [_jsxs("div", { className: styles.header, children: [_jsx("div", { className: styles.headerIcon, children: _jsx(LayoutTemplate, { size: 20 }) }), _jsxs("div", { children: [_jsx("h2", { children: editTemplate ? 'Edit Template' : 'New Template' }), _jsx("p", { children: "Create reusable content for your campaigns" })] }), _jsx("button", { className: styles.closeBtn, onClick: onClose, "aria-label": "Close", children: _jsx(X, { size: 20 }) })] }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: styles.form, children: [errorText && _jsx("div", { className: styles.error, style: { paddingBottom: '10px' }, children: errorText }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "template-name", children: "Template Name *" }), _jsx("input", { id: "template-name", placeholder: "e.g. Welcome Series 1", ...register('name'), className: errors.name ? styles.inputError : '' }), errors.name && _jsx("span", { className: styles.error, children: errors.name.message })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "template-type", children: "Type *" }), _jsxs("select", { id: "template-type", ...register('type'), children: [_jsx("option", { value: "email", children: "\uD83D\uDCE7 Email" }), _jsx("option", { value: "sms", children: "\uD83D\uDCF1 SMS" }), _jsx("option", { value: "push", children: "\uD83D\uDD14 Push Notification" })] })] }), type === 'email' && (_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "template-subject", children: "Email Subject" }), _jsx("input", { id: "template-subject", placeholder: "Hi {{firstName}}, welcome to...", ...register('subject') })] })), type === 'email' ? (_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "template-html", children: "HTML Content" }), _jsx("textarea", { id: "template-html", rows: 6, placeholder: "<p>Hello {{firstName}},</p>", ...register('htmlContent'), style: { fontFamily: 'monospace', resize: 'vertical' } })] })) : (_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "template-content", children: "Text Content" }), _jsx("textarea", { id: "template-content", rows: 4, placeholder: "Hello {{firstName}}...", ...register('content'), style: { resize: 'vertical' } })] })), _jsxs("div", { className: styles.actions, children: [_jsx("button", { type: "button", className: "btn btn-secondary", onClick: onClose, children: "Cancel" }), _jsx("button", { type: "submit", className: "btn btn-primary", disabled: isPending, children: isPending ? (_jsxs(_Fragment, { children: [_jsx(Loader2, { size: 16, className: "animate-spin" }), " Saving..."] })) : ('Save Template') })] })] })] }) }));
}
