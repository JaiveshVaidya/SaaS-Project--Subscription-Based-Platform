import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Home from './components/Home';
import Pricing from './components/Pricing';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import AdminDashboard from './components/AdminDashboard';
import { Sparkles, Globe, Heart } from 'lucide-react';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [currentView, setView] = useState('home');
  const [apiUsage, setApiUsage] = useState({ request_count: 0, last_reset_date: '' });
  const [recentTransactions, setRecentTransactions] = useState([]);

  // Authenticate user login action
  const login = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
  };

  // Sign out user action
  const logout = () => {
    setToken(null);
    setUser(null);
    setApiUsage({ request_count: 0, last_reset_date: '' });
    setRecentTransactions([]);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setView('home');
  };

  // Fetch updated profile, active subscription status, and quotas
  const refreshProfile = async () => {
    if (!token) return;
    try {
      const res = await fetch('http://localhost:5000/api/auth/profile', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setApiUsage(data.apiUsage);
        setRecentTransactions(data.recentTransactions);
        localStorage.setItem('user', JSON.stringify(data.user));
      } else {
        // Token has likely expired
        if (res.status === 401 || res.status === 403) {
          logout();
        }
      }
    } catch (error) {
      console.error('Failed to sync profile metrics:', error);
    }
  };

  // Sync profile details on mount or token changes
  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token]);

  return (
    <div className="app-container">
      {/* Navigation Header */}
      <Navbar 
        currentView={currentView} 
        setView={setView} 
        user={user} 
        logout={logout} 
      />

      {/* Main View Router */}
      <main className="main-content">
        {currentView === 'home' && (
          <Home setView={setView} user={user} />
        )}
        
        {currentView === 'pricing' && (
          <Pricing 
            user={user} 
            token={token} 
            setView={setView} 
            refreshProfile={refreshProfile} 
          />
        )}
        
        {currentView === 'auth' && (
          <Auth 
            login={login} 
            setView={setView} 
          />
        )}
        
        {currentView === 'dashboard' && (
          user ? (
            <Dashboard 
              user={user} 
              token={token} 
              apiUsage={apiUsage} 
              recentTransactions={recentTransactions} 
              refreshProfile={refreshProfile} 
              setView={setView} 
            />
          ) : (
            <Auth login={login} setView={setView} />
          )
        )}
        
        {currentView === 'admin' && (
          user && user.role === 'admin' ? (
            <AdminDashboard token={token} />
          ) : (
            <Home setView={setView} user={user} />
          )
        )}
      </main>

      {/* Premium Footer */}
      <footer style={styles.footer}>
        <div style={styles.footerContainer}>
          <div style={styles.footerBrand}>
            <Sparkles size={20} color="#6366f1" />
            <span style={styles.brandName}>SaaSify Platform Hub</span>
          </div>
          <p style={styles.copyright}>
            &copy; {new Date().getFullYear()} SaaSify Inc. All rights reserved. Crafted with{' '}
            <Heart size={12} color="#ec4899" fill="#ec4899" /> for scaling products.
          </p>
          <div style={styles.footerLinks}>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer" style={styles.githubLink}>
              <Globe size={18} />
              <span>Github</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

const styles = {
  footer: {
    background: 'rgba(11, 15, 25, 0.95)',
    borderTop: '1px solid var(--border-color)',
    padding: '2rem 1rem',
    marginTop: 'auto',
  },
  footerContainer: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '1rem',
    fontSize: '0.85rem',
    color: 'var(--text-secondary)',
  },
  footerBrand: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  brandName: {
    fontWeight: 700,
    color: 'white',
  },
  copyright: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
  },
  footerLinks: {
    display: 'flex',
    alignItems: 'center',
  },
  githubLink: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    color: 'var(--text-secondary)',
    transition: 'color 0.2s',
  }
};

export default App;
