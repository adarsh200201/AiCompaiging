import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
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
export function CreateCampaignModal({ onClose }) {
    const createCampaign = useCreateCampaign();
    const { register, handleSubmit, formState: { errors } } = useForm({
        resolver: zodResolver(schema),
        defaultValues: { type: 'email' },
    });
    const onSubmit = async (data) => {
        await createCampaign.mutateAsync({
            ...data,
            scheduledAt: data.scheduledAt ? new Date(data.scheduledAt).toISOString() : undefined,
        });
        onClose();
    };
    return (_jsx("div", { className: styles.overlay, onClick: (e) => e.target === e.currentTarget && onClose(), children: _jsxs("div", { className: styles.modal, children: [_jsxs("div", { className: styles.header, children: [_jsx("div", { className: styles.headerIcon, children: _jsx(Megaphone, { size: 20 }) }), _jsxs("div", { children: [_jsx("h2", { children: "New Campaign" }), _jsx("p", { children: "Create a new campaign to reach your audience" })] }), _jsx("button", { className: styles.closeBtn, onClick: onClose, "aria-label": "Close", children: _jsx(X, { size: 20 }) })] }), _jsxs("form", { onSubmit: handleSubmit(onSubmit), className: styles.form, id: "create-campaign-form", children: [_jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "campaign-name", children: "Campaign Name *" }), _jsx("input", { id: "campaign-name", placeholder: "e.g. Black Friday Email Blast", ...register('name'), className: errors.name ? styles.inputError : '' }), errors.name && _jsx("span", { className: styles.error, children: errors.name.message })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "campaign-type", children: "Campaign Type *" }), _jsxs("select", { id: "campaign-type", ...register('type'), children: [_jsx("option", { value: "email", children: "\uD83D\uDCE7 Email" }), _jsx("option", { value: "sms", children: "\uD83D\uDCF1 SMS" }), _jsx("option", { value: "push", children: "\uD83D\uDD14 Push Notification" }), _jsx("option", { value: "in_app", children: "\uD83D\uDCAC In-App Message" })] })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "campaign-description", children: "Description" }), _jsx("textarea", { id: "campaign-description", rows: 3, placeholder: "Optional description of this campaign...", ...register('description'), style: { resize: 'vertical' } })] }), _jsxs("div", { className: styles.field, children: [_jsx("label", { htmlFor: "campaign-scheduled", children: "Schedule (optional)" }), _jsx("input", { id: "campaign-scheduled", type: "datetime-local", ...register('scheduledAt') }), _jsx("p", { className: styles.hint, children: "Leave empty to save as draft and launch manually" })] }), _jsxs("div", { className: styles.actions, children: [_jsx("button", { type: "button", className: "btn btn-secondary", onClick: onClose, children: "Cancel" }), _jsx("button", { type: "submit", id: "create-campaign-submit", className: "btn btn-primary", disabled: createCampaign.isPending, children: createCampaign.isPending ? (_jsxs(_Fragment, { children: [_jsx(Loader2, { size: 16, className: "animate-spin" }), " Creating..."] })) : ('Create Campaign') })] })] })] }) }));
}
