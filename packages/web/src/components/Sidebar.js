import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Megaphone, Users, FileText, BarChart3, Settings, ChevronLeft, Zap, } from 'lucide-react';
import styles from './Sidebar.module.css';
import clsx from 'clsx';
const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/campaigns', label: 'Campaigns', icon: Megaphone },
    { path: '/contacts', label: 'Contacts', icon: Users },
    { path: '/templates', label: 'Templates', icon: FileText },
    { path: '/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/settings', label: 'Settings', icon: Settings },
];
export function Sidebar({ isOpen, onToggle }) {
    return (_jsxs("aside", { className: clsx(styles.sidebar, !isOpen && styles.collapsed), children: [_jsxs("div", { className: styles.logo, children: [_jsx("div", { className: styles.logoIcon, children: _jsx(Zap, { size: 18 }) }), isOpen && _jsx("span", { className: styles.logoText, children: "CampaignAI" })] }), _jsx("nav", { className: styles.nav, children: navItems.map(({ path, label, icon: Icon }) => (_jsxs(NavLink, { to: path, className: ({ isActive }) => clsx(styles.navItem, isActive && styles.active), title: !isOpen ? label : undefined, children: [_jsx(Icon, { size: 20, className: styles.navIcon }), isOpen && _jsx("span", { className: styles.navLabel, children: label }), isOpen && _jsx("span", { className: styles.navIndicator })] }, path))) }), _jsx("button", { className: styles.toggleBtn, onClick: onToggle, "aria-label": "Toggle sidebar", children: _jsx(ChevronLeft, { size: 18, className: clsx(styles.toggleIcon, !isOpen && styles.rotated) }) })] }));
}
