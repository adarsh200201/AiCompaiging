import { Outlet } from 'react-router-dom';
import styles from './AuthLayout.module.css';

export function AuthLayout() {
  return (
    <div className={styles.wrapper}>
      <div className={styles.bg}>
        <div className={styles.blob1} />
        <div className={styles.blob2} />
        <div className={styles.grid} />
      </div>
      <div className={styles.content}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>⚡</div>
          <span>CampaignAI</span>
        </div>
        <div className={styles.card}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
