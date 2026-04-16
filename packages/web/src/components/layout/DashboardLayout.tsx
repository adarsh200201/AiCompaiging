import { Outlet } from 'react-router-dom';
import { useState } from 'react';
import { Sidebar } from '../Sidebar';
import { TopBar } from '../TopBar';
import styles from './DashboardLayout.module.css';

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className={styles.layout} data-sidebar-open={sidebarOpen}>
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen((prev) => !prev)} />
      <div className={styles.main}>
        <TopBar onMenuToggle={() => setSidebarOpen((prev) => !prev)} />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
