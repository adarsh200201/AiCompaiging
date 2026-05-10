import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Bell, Search, Menu, LogOut } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import styles from './TopBar.module.css';
export function TopBar({ onMenuToggle }) {
    const { user, logout } = useAuthStore();
    return (_jsxs("header", { className: styles.topBar, children: [_jsxs("div", { className: styles.left, children: [_jsx("button", { className: styles.menuBtn, onClick: onMenuToggle, "aria-label": "Toggle menu", children: _jsx(Menu, { size: 20 }) }), _jsxs("div", { className: styles.search, children: [_jsx(Search, { size: 16, className: styles.searchIcon }), _jsx("input", { placeholder: "Search campaigns, contacts...", id: "global-search" })] })] }), _jsxs("div", { className: styles.right, children: [_jsxs("button", { className: styles.iconBtn, "aria-label": "Notifications", children: [_jsx(Bell, { size: 20 }), _jsx("span", { className: styles.badge })] }), _jsx("div", { className: styles.divider }), _jsxs("div", { className: styles.userMenu, children: [_jsxs("div", { className: styles.avatar, children: [user?.firstName?.[0], user?.lastName?.[0]] }), _jsxs("div", { className: styles.userInfo, children: [_jsxs("span", { className: styles.userName, children: [user?.firstName, " ", user?.lastName] }), _jsx("span", { className: styles.userRole, children: user?.role })] }), _jsx("button", { className: styles.iconBtn, onClick: () => logout(), "aria-label": "Logout", title: "Logout", children: _jsx(LogOut, { size: 18 }) })] })] })] }));
}
