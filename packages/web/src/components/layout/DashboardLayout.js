import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { Sidebar } from '../Sidebar';
import { TopBar } from '../TopBar';
import styles from './DashboardLayout.module.css';
export function DashboardLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    return (_jsxs("div", { className: styles.layout, "data-sidebar-open": sidebarOpen, children: [_jsx(Sidebar, { isOpen: sidebarOpen, onToggle: () => setSidebarOpen((prev) => !prev) }), _jsxs("div", { className: styles.main, children: [_jsx(TopBar, { onMenuToggle: () => setSidebarOpen((prev) => !prev) }), _jsx("main", { className: styles.content, children: _jsx(Outlet, {}) })] })] }));
}
