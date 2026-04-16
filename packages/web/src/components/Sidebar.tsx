import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Megaphone, Users, FileText, BarChart3,
  Settings, ChevronLeft, Zap,
} from 'lucide-react';
import styles from './Sidebar.module.css';
import clsx from 'clsx';

const navItems = [
  { path: '/dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
  { path: '/campaigns',  label: 'Campaigns',   icon: Megaphone },
  { path: '/contacts',   label: 'Contacts',    icon: Users },
  { path: '/templates',  label: 'Templates',   icon: FileText },
  { path: '/analytics',  label: 'Analytics',   icon: BarChart3 },
  { path: '/settings',   label: 'Settings',    icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function Sidebar({ isOpen, onToggle }: SidebarProps) {
  return (
    <aside className={clsx(styles.sidebar, !isOpen && styles.collapsed)}>
      {/* Logo */}
      <div className={styles.logo}>
        <div className={styles.logoIcon}><Zap size={18} /></div>
        {isOpen && <span className={styles.logoText}>CampaignAI</span>}
      </div>

      {/* Navigation */}
      <nav className={styles.nav}>
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) => clsx(styles.navItem, isActive && styles.active)}
            title={!isOpen ? label : undefined}
          >
            <Icon size={20} className={styles.navIcon} />
            {isOpen && <span className={styles.navLabel}>{label}</span>}
            {isOpen && <span className={styles.navIndicator} />}
          </NavLink>
        ))}
      </nav>

      {/* Toggle button */}
      <button className={styles.toggleBtn} onClick={onToggle} aria-label="Toggle sidebar">
        <ChevronLeft size={18} className={clsx(styles.toggleIcon, !isOpen && styles.rotated)} />
      </button>
    </aside>
  );
}
