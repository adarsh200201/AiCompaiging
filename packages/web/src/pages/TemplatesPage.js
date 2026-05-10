import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Plus, Edit2, Trash2, LayoutTemplate, Eye } from 'lucide-react';
import { useTemplates, useDeleteTemplate } from '../hooks/useTemplates';
import { CreateTemplateModal } from '../components/CreateTemplateModal';
import styles from './CampaignsPage.module.css';
export function TemplatesPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingTemplate, setEditingTemplate] = useState(null);
    const [previewTemplate, setPreviewTemplate] = useState(null);
    const { data, isLoading } = useTemplates();
    const deleteMutation = useDeleteTemplate();
    const handleEdit = (tmpl) => {
        setEditingTemplate(tmpl);
        setIsModalOpen(true);
    };
    const handleClose = () => {
        setEditingTemplate(null);
        setIsModalOpen(false);
    };
    return (_jsxs("div", { className: styles.page, children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsxs("div", { children: [_jsx("h1", { children: "Templates" }), _jsxs("p", { className: "text-sm text-muted mt-1", children: [data?.total ?? 0, " total templates"] })] }), _jsxs("button", { className: "btn btn-primary", onClick: () => setIsModalOpen(true), children: [_jsx(Plus, { size: 18 }), " New Template"] })] }), _jsx("div", { className: "table-container", children: _jsxs("table", { children: [_jsx("thead", { children: _jsxs("tr", { children: [_jsx("th", { children: "Template Name" }), _jsx("th", { children: "Type" }), _jsx("th", { children: "Subject" }), _jsx("th", { children: "Last Updated" }), _jsx("th", { children: "Actions" })] }) }), _jsx("tbody", { children: isLoading ? (Array.from({ length: 5 }).map((_, i) => (_jsx("tr", { children: Array.from({ length: 5 }).map((_, j) => (_jsx("td", { children: _jsx("div", { className: "skeleton", style: { height: 20, width: '80%' } }) }, j))) }, i)))) : data?.data?.length ? (data.data.map((t) => (_jsxs("tr", { children: [_jsx("td", { className: "font-medium", children: _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(LayoutTemplate, { size: 16, className: "text-muted" }), t.name] }) }), _jsx("td", { children: _jsx("span", { className: "badge badge-info", children: t.type }) }), _jsx("td", { className: "text-muted text-sm truncate max-w-[200px]", children: t.subject || '—' }), _jsx("td", { className: "text-sm text-muted", children: new Date(t.updatedAt).toLocaleDateString() }), _jsx("td", { children: _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { className: "btn btn-sm btn-secondary", onClick: () => setPreviewTemplate(t), children: _jsx(Eye, { size: 14 }) }), _jsx("button", { className: "btn btn-sm btn-secondary", onClick: () => handleEdit(t), children: _jsx(Edit2, { size: 14 }) }), _jsx("button", { className: "btn btn-sm btn-danger", onClick: () => {
                                                        if (confirm('Are you sure you want to delete this template?')) {
                                                            deleteMutation.mutate(t.id);
                                                        }
                                                    }, children: _jsx(Trash2, { size: 14 }) })] }) })] }, t.id)))) : (_jsx("tr", { children: _jsx("td", { colSpan: 5, children: _jsxs("div", { className: styles.empty, children: [_jsx("p", { children: "No templates found" }), _jsx("button", { className: "btn btn-primary btn-sm", onClick: () => setIsModalOpen(true), children: "Create your first template" })] }) }) })) })] }) }), isModalOpen && (_jsx(CreateTemplateModal, { onClose: handleClose, editTemplate: editingTemplate })), previewTemplate && (_jsx("div", { className: styles.overlay, onClick: () => setPreviewTemplate(null), children: _jsxs("div", { className: styles.modal, style: { maxWidth: '600px', cursor: 'default' }, onClick: (e) => e.stopPropagation(), children: [_jsxs("div", { className: styles.header, children: [_jsx("div", { className: styles.headerIcon, children: _jsx(Eye, { size: 20 }) }), _jsxs("div", { children: [_jsxs("h2", { children: ["Preview: ", previewTemplate.name] }), _jsxs("p", { children: ["Subject: ", previewTemplate.subject || 'N/A'] })] })] }), _jsx("div", { className: "p-4", style: { maxHeight: '60vh', overflowY: 'auto' }, children: _jsx("div", { className: "bg-white text-black p-4 rounded border", dangerouslySetInnerHTML: { __html: (previewTemplate.htmlContent || previewTemplate.content || '') } }) })] }) }))] }));
}
