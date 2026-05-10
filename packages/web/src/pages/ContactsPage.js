import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contactsApi } from '../services/apiClient';
import { UserPlus, Upload, Trash2, Search, Mail, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { CreateContactModal } from '../components/CreateContactModal';
import styles from './ContactsPage.module.css';
export function ContactsPage() {
    const [search, setSearch] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const qc = useQueryClient();
    const { data, isLoading } = useQuery({
        queryKey: ['contacts', search],
        queryFn: () => contactsApi.list({ search: search || undefined }).then((r) => r.data),
    });
    const deleteMutation = useMutation({
        mutationFn: (id) => contactsApi.delete(id),
        onSuccess: () => { toast.success('Contact deleted'); qc.invalidateQueries({ queryKey: ['contacts'] }); },
    });
    const handleImport = async (e) => {
        const file = e.target.files?.[0];
        if (!file)
            return;
        try {
            const res = await contactsApi.import(file);
            toast.success(`Imported ${res.data.data.imported} contacts`);
            qc.invalidateQueries({ queryKey: ['contacts'] });
        }
        catch {
            toast.error('Import failed');
        }
    };
    return (_jsxs("div", { className: styles.page, children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsxs("div", { children: [_jsx("h1", { children: "Contacts" }), _jsxs("p", { className: "text-sm text-muted mt-1", children: [data?.total ?? 0, " contacts"] })] }), _jsxs("div", { className: "flex gap-3", children: [_jsxs("label", { className: "btn btn-secondary", id: "import-contacts-btn", children: [_jsx(Upload, { size: 18 }), " Import CSV", _jsx("input", { type: "file", accept: ".csv", className: styles.fileInput, onChange: handleImport })] }), _jsxs("button", { className: "btn btn-primary", id: "add-contact-btn", onClick: () => setIsModalOpen(true), children: [_jsx(UserPlus, { size: 18 }), " Add Contact"] })] })] }), _jsxs("div", { className: styles.searchBox, children: [_jsx(Search, { size: 16, className: styles.searchIcon }), _jsx("input", { id: "contact-search", placeholder: "Search by name, email, phone...", value: search, onChange: (e) => setSearch(e.target.value) })] }), _jsx("div", { className: "table-container", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Contact" }), _jsx("th", { children: "Email" }), _jsx("th", { children: "Phone" }), _jsx("th", { children: "Tags" }), _jsx("th", { children: "Status" }), _jsx("th", { children: "Source" }), _jsx("th", { children: "Added" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: isLoading ? (Array.from({ length: 8 }).map((_, i) => (_jsx("tr", { children: Array.from({ length: 8 }).map((_, j) => (_jsx("td", { children: _jsx("div", { className: "skeleton", style: { height: 18, width: '70%', borderRadius: 4 } }) }, j))) }, i)))) : data?.data?.length ? data.data.map((c) => (_jsxs("tr", { children: [_jsx("td", { children: _jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: styles.avatar, children: (c.firstName?.[0] || c.email[0]).toUpperCase() }), _jsx("div", { children: _jsx("div", { style: { color: 'var(--color-text-primary)', fontWeight: 600 }, children: c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : '—' }) })] }) }), _jsx("td", { children: _jsxs("a", { href: `mailto:${c.email}`, className: "flex items-center gap-1 text-sm", style: { color: 'var(--color-text-secondary)' }, children: [_jsx(Mail, { size: 13 }), " ", c.email] }) }), _jsx("td", { className: "text-sm", children: c.phone ? _jsxs("span", { className: "flex items-center gap-1", children: [_jsx(Phone, { size: 13 }), c.phone] }) : '—' }), _jsx("td", { children: _jsx("div", { className: "flex gap-1", style: { flexWrap: 'wrap' }, children: (c.tags || []).slice(0, 2).map((tag) => (_jsx("span", { className: "badge badge-muted", children: tag }, tag))) }) }), _jsx("td", { children: _jsx("span", { className: `badge badge-${c.status === 'active' ? 'success' : 'danger'}`, children: c.status }) }), _jsx("td", { className: "text-sm text-muted", children: c.source || '—' }), _jsx("td", { className: "text-sm", children: new Date(c.createdAt).toLocaleDateString() }), _jsx("td", { children: _jsx("button", { className: "btn btn-sm btn-danger", onClick: () => deleteMutation.mutate(c.id), children: _jsx(Trash2, { size: 14 }) }) })] }, c.id))) : (_jsx("tr", { children: _jsx("td", { colSpan: 8, style: { textAlign: 'center', padding: '60px', color: 'var(--color-text-muted)' }, children: "No contacts yet. Import a CSV or add manually." }) })) })] }) }), isModalOpen && (_jsx(CreateContactModal, { onClose: () => setIsModalOpen(false) }))] }));
}
