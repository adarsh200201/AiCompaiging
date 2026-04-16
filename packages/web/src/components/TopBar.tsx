import { Bell, Search, Menu, LogOut, User } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import styles from './TopBar.module.css';

interface TopBarProps {
  onMenuToggle: () => void;
}

export function TopBar({ onMenuToggle }: TopBarProps) {
  const { user, logout } = useAuthStore();

  return (
    <header className={styles.topBar}>
      <div className={styles.left}>
        <button className={styles.menuBtn} onClick={onMenuToggle} aria-label="Toggle menu">
          <Menu size={20} />
        </button>
        <div className={styles.search}>
          <Search size={16} className={styles.searchIcon} />
          <input placeholder="Search campaigns, contacts..." id="global-search" />
        </div>
      </div>

      <div className={styles.right}>
        <button className={styles.iconBtn} aria-label="Notifications">
          <Bell size={20} />
          <span className={styles.badge} />
        </button>

        <div className={styles.divider} />

        <div className={styles.userMenu}>
          <div className={styles.avatar}>
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.firstName} {user?.lastName}</span>
            <span className={styles.userRole}>{user?.role}</span>
          </div>
          <button className={styles.iconBtn} onClick={() => logout()} aria-label="Logout" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
