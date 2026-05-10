import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Outlet } from 'react-router-dom';
import styles from './AuthLayout.module.css';
export function AuthLayout() {
    return (_jsxs("div", { className: styles.wrapper, children: [_jsxs("div", { className: styles.bg, children: [_jsx("div", { className: styles.blob1 }), _jsx("div", { className: styles.blob2 }), _jsx("div", { className: styles.grid })] }), _jsxs("div", { className: styles.content, children: [_jsxs("div", { className: styles.logo, children: [_jsx("div", { className: styles.logoIcon, children: "\u26A1" }), _jsx("span", { children: "CampaignAI" })] }), _jsx("div", { className: styles.card, children: _jsx(Outlet, {}) })] })] }));
}
