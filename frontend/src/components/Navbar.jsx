import React from 'react';
import { Sparkles, LogOut, LayoutDashboard, CreditCard, User, Shield } from 'lucide-react';

export default function Navbar({ currentView, setView, user, logout }) {
  return (
    <nav style={styles.navbar}>
      <div style={styles.navBrand} onClick={() => setView('home')}>
        <Sparkles size={24} color="#6366f1" />
        <span style={styles.logoText}>SaaSify</span>
      </div>

      <div style={styles.navLinks}>
        <button 
          style={{...styles.navLink, ...(currentView === 'home' ? styles.activeNavLink : {})}} 
          onClick={() => setView('home')}
        >
          Home
        </button>
        <button 
          style={{...styles.navLink, ...(currentView === 'pricing' ? styles.activeNavLink : {})}} 
          onClick={() => setView('pricing')}
        >
          Pricing
        </button>

        {user && (
          <button 
            style={{...styles.navLink, ...(currentView === 'dashboard' ? styles.activeNavLink : {})}} 
            onClick={() => setView('dashboard')}
          >
            <LayoutDashboard size={16} />
            Console
          </button>
        )}

        {user && user.role === 'admin' && (
          <button 
            style={{...styles.navLink, ...(currentView === 'admin' ? styles.activeNavLink : {})}} 
            onClick={() => setView('admin')}
          >
            <Shield size={16} color="#f59e0b" />
            Admin
          </button>
        )}
      </div>

      <div style={styles.navAuth}>
        {user ? (
          <div style={styles.profileSection}>
            <div style={styles.userInfo}>
              <span style={styles.userName}>{user.name}</span>
              <span className={`badge badge-${user.plan_name?.toLowerCase()}`}>
                {user.plan_name}
              </span>
            </div>
            <button style={styles.logoutBtn} onClick={logout} title="Log Out">
              <LogOut size={18} />
            </button>
          </div>
        ) : (
          <button style={styles.loginBtn} onClick={() => setView('auth')}>
            <User size={16} />
            Sign In
          </button>
        )}
      </div>
    </nav>
  );
}

const styles = {
  navbar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1.25rem 2rem',
    background: 'rgba(17, 23, 38, 0.8)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--border-color)',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  navBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    cursor: 'pointer',
  },
  logoText: {
    fontSize: '1.25rem',
    fontWeight: 800,
    letterSpacing: '-0.02em',
    background: 'linear-gradient(135deg, #fff 0%, #a5b4fc 100%)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  navLinks: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  navLink: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
    padding: '0.5rem 1rem',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    transition: 'all 0.2s ease',
  },
  activeNavLink: {
    color: 'var(--text-primary)',
    background: 'rgba(255, 255, 255, 0.05)',
  },
  navAuth: {
    display: 'flex',
    alignItems: 'center',
  },
  profileSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
  },
  userInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: '0.2rem',
  },
  userName: {
    fontWeight: 600,
    fontSize: '0.875rem',
  },
  logoutBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '0.5rem',
    borderRadius: 'var(--radius-sm)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s ease',
  },
  loginBtn: {
    background: 'linear-gradient(135deg, var(--accent-primary) 0%, #4f46e5 100%)',
    color: 'white',
    border: 'none',
    borderRadius: 'var(--radius-sm)',
    padding: '0.6rem 1.2rem',
    fontWeight: 600,
    fontSize: '0.875rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    boxShadow: '0 4px 12px 0 rgba(99, 102, 241, 0.3)',
  }
};
