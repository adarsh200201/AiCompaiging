import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { Building2, User, Key, Bell, Shield, LogOut } from 'lucide-react';
import styles from './DashboardPage.module.css';

export function SettingsPage() {
  const { user, logout } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>Settings</h1>
          <p>Manage your account, organization, and preferences.</p>
        </div>
      </div>

      <div className="flex gap-8 mt-6">
        {/* Sidebar Nav */}
        <div className="w-64 flex-shrink-0">
          <nav className="flex flex-col gap-1">
            <button 
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'profile' ? 'bg-[var(--color-surface-2)] text-[var(--color-primary-light)]' : 'text-muted hover:bg-[var(--color-surface)] hover:text-white'}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={18} /> My Profile
            </button>
            <button 
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'organization' ? 'bg-[var(--color-surface-2)] text-[var(--color-primary-light)]' : 'text-muted hover:bg-[var(--color-surface)] hover:text-white'}`}
              onClick={() => setActiveTab('organization')}
            >
              <Building2 size={18} /> Organization
            </button>
            <button 
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${activeTab === 'api' ? 'bg-[var(--color-surface-2)] text-[var(--color-primary-light)]' : 'text-muted hover:bg-[var(--color-surface)] hover:text-white'}`}
              onClick={() => setActiveTab('api')}
            >
              <Key size={18} /> API & Integrations
            </button>
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 card p-8 h-fit">
          {activeTab === 'profile' && (
            <div className="flex flex-col gap-6 animate-fadeIn">
              <div className="border-b border-[var(--color-border)] pb-4 mb-2">
                <h2 className="text-xl font-medium">Profile Settings</h2>
                <p className="text-muted text-sm mt-1">Manage your personal information.</p>
              </div>
              
              <div className="grid grid-cols-2 gap-6 max-w-2xl">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">First Name</label>
                  <input type="text" defaultValue={user?.firstName} className="bg-[var(--color-background)] border border-[var(--color-border)] p-2.5 rounded-lg focus:outline-none focus:border-[var(--color-primary)]" />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Last Name</label>
                  <input type="text" defaultValue={user?.lastName} className="bg-[var(--color-background)] border border-[var(--color-border)] p-2.5 rounded-lg focus:outline-none focus:border-[var(--color-primary)]" />
                </div>
                <div className="flex flex-col gap-2 col-span-2">
                  <label className="text-sm font-medium">Email Address</label>
                  <input type="email" defaultValue={user?.email} disabled className="bg-[var(--color-background)] border border-[var(--color-border)] p-2.5 rounded-lg opacity-60 cursor-not-allowed" />
                </div>
                
                <div className="col-span-2 flex justify-between items-center mt-4 pt-6 border-t border-[var(--color-border)]">
                  <button className="flex items-center gap-2 text-[var(--color-danger)] hover:underline" onClick={logout}>
                    <LogOut size={16} /> Sign Out
                  </button>
                  <button className="btn btn-primary">Save Changes</button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'organization' && (
            <div className="flex flex-col gap-6 animate-fadeIn">
              <div className="border-b border-[var(--color-border)] pb-4 mb-2">
                <h2 className="text-xl font-medium">Organization Settings</h2>
                <p className="text-muted text-sm mt-1">Manage workspace details and members.</p>
              </div>
              
              <div className="flex flex-col gap-6 max-w-2xl">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Organization ID</label>
                  <div className="flex gap-2">
                    <input type="text" readOnly value={user?.organizationId} className="flex-1 bg-[var(--color-background)] border border-[var(--color-border)] p-2.5 rounded-lg text-sm text-muted font-mono" />
                    <button className="btn btn-secondary" onClick={() => navigator.clipboard.writeText(user?.organizationId || '')}>Copy</button>
                  </div>
                </div>
                
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium">Subscription Plan</label>
                  <div className="p-4 border border-[var(--color-border)] rounded-lg bg-[var(--color-surface-2)] flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--color-primary-glow)] text-[var(--color-primary)] flex items-center justify-center">
                        <Shield size={20} />
                      </div>
                      <div>
                        <h4 className="font-medium text-white">Starter Plan</h4>
                        <p className="text-xs text-muted">Up to 10,000 contacts</p>
                      </div>
                    </div>
                    <button className="btn btn-secondary text-sm">Upgrade</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'api' && (
            <div className="flex flex-col gap-6 animate-fadeIn">
              <div className="border-b border-[var(--color-border)] pb-4 mb-2">
                <h2 className="text-xl font-medium">API Keys & Integrations</h2>
                <p className="text-muted text-sm mt-1">Connect your workspace with other tools via REST API.</p>
              </div>
              
              <div className="p-8 border border-dashed border-[var(--color-border)] rounded-xl flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--color-surface-2)] flex items-center justify-center mb-4">
                  <Key size={28} className="text-muted" />
                </div>
                <h3 className="font-medium mb-2">No API Keys Generated</h3>
                <p className="text-muted text-sm max-w-sm mb-6">Create an API key to securely authenticate external requests to completely automate your campaigns.</p>
                <button className="btn btn-primary">Generate Secret Key</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
