import React, { useState, useEffect } from 'react';
import { 
  Users, CreditCard, Layers, TrendingUp, Shield, 
  Trash2, Edit, Save, X, RefreshCw, AlertCircle
} from 'lucide-react';

export default function AdminDashboard({ token }) {
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [recentTx, setRecentTx] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Edit State
  const [editingUserId, setEditingUserId] = useState(null);
  const [editPlan, setEditPlan] = useState('free');

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      // 1. Fetch metrics
      const metricsRes = await fetch('http://localhost:5000/api/admin/metrics', { headers });
      const metricsData = await metricsRes.json();
      if (!metricsRes.ok) throw new Error(metricsData.error);
      setMetrics(metricsData.metrics);
      setRecentTx(metricsData.recentTransactions);

      // 2. Fetch users
      const usersRes = await fetch('http://localhost:5000/api/admin/users', { headers });
      const usersData = await usersRes.json();
      if (!usersRes.ok) throw new Error(usersData.error);
      setUsers(usersData);

    } catch (err) {
      console.error('Admin dashboard fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleUpdateSubscription = async (userId) => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}/subscription`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ planName: editPlan })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      alert(data.message);
      setEditingUserId(null);
      fetchData(); // reload
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently delete this user and all their subscriptions/usages?')) {
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      alert(data.message);
      fetchData(); // reload
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.container} className="animate-fade-in">
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Admin Panel Dashboard</h1>
          <p style={styles.subtitle}>Track billing cycles, audit active profiles, and manage subscription quotas.</p>
        </div>
        <button style={styles.refreshBtn} onClick={fetchData} disabled={loading}>
          <RefreshCw size={16} />
          <span>Reload Metrics</span>
        </button>
      </div>

      {error && (
        <div style={styles.errorAlert}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      {metrics && (
        <div style={styles.statsRow}>
          <div className="glass-card" style={styles.statCard}>
            <div style={styles.statIconWrapper}><Users size={20} color="var(--accent-primary)" /></div>
            <div style={styles.statInfo}>
              <span style={styles.statVal}>{metrics.totalUsers}</span>
              <span style={styles.statLabel}>Total Signups</span>
            </div>
          </div>
          
          <div className="glass-card" style={styles.statCard}>
            <div style={styles.statIconWrapper}><TrendingUp size={20} color="var(--success)" /></div>
            <div style={styles.statInfo}>
              <span style={styles.statVal}>₹{metrics.totalRevenue}</span>
              <span style={styles.statLabel}>Platform Revenue</span>
            </div>
          </div>

          <div className="glass-card" style={styles.statCard}>
            <div style={styles.statIconWrapper}><Layers size={20} color="var(--accent-secondary)" /></div>
            <div style={styles.statInfo}>
              <div style={styles.distributionRow}>
                <span>Free: {metrics.activeSubscriptions.free}</span>
                <span>Pro: {metrics.activeSubscriptions.pro}</span>
                <span>Prem: {metrics.activeSubscriptions.premium}</span>
              </div>
              <span style={styles.statLabel}>Active Subscribers</span>
            </div>
          </div>
        </div>
      )}

      {/* Users Management */}
      <div className="glass-card" style={styles.tableCard}>
        <h2 style={styles.tableTitle}>User Accounts Management</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Active Plan</th>
                <th>API Usage</th>
                <th>Joined Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const isEditing = editingUserId === u.id;
                return (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-free'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td>
                      {isEditing ? (
                        <select 
                          className="form-input"
                          style={styles.inlineSelect}
                          value={editPlan}
                          onChange={(e) => setEditPlan(e.target.value)}
                        >
                          <option value="free">Free</option>
                          <option value="pro">Pro</option>
                          <option value="premium">Premium</option>
                        </select>
                      ) : (
                        <span className={`badge badge-${u.plan_name?.toLowerCase()}`}>
                          {u.plan_name || 'free'}
                        </span>
                      )}
                    </td>
                    <td><code>{u.api_requests || 0} calls</code></td>
                    <td>{new Date(u.created_at).toLocaleDateString()}</td>
                    <td>
                      <div style={styles.actionCell}>
                        {isEditing ? (
                          <>
                            <button 
                              style={styles.actionBtnSuccess} 
                              onClick={() => handleUpdateSubscription(u.id)}
                              title="Save Subscription Override"
                            >
                              <Save size={16} />
                            </button>
                            <button 
                              style={styles.actionBtnCancel} 
                              onClick={() => setEditingUserId(null)}
                              title="Cancel"
                            >
                              <X size={16} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button 
                              style={styles.actionBtnEdit} 
                              onClick={() => {
                                setEditingUserId(u.id);
                                setEditPlan(u.plan_name || 'free');
                              }}
                              title="Override Subscription Plan"
                            >
                              <Edit size={16} />
                            </button>
                            <button 
                              style={styles.actionBtnDelete} 
                              onClick={() => handleDeleteUser(u.id)}
                              title="Delete User"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Payments logs */}
      <div className="glass-card" style={styles.tableCard}>
        <h2 style={styles.tableTitle}>Recent Transactions History Audit</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Reference Order</th>
                <th>Subscriber Name</th>
                <th>Email</th>
                <th>Amount Billed</th>
                <th>Billed Tier</th>
                <th>Payment Status</th>
                <th>Completed Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {recentTx.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{textAlign: 'center', color: 'var(--text-muted)', padding: '1.5rem 0'}}>
                    No transactions captured on platform.
                  </td>
                </tr>
              ) : (
                recentTx.map((tx, idx) => (
                  <tr key={idx}>
                    <td><code>{tx.order_id}</code></td>
                    <td><strong>{tx.user_name}</strong></td>
                    <td>{tx.user_email}</td>
                    <td>₹{tx.amount}</td>
                    <td><span className={`badge badge-${tx.plan_name}`}>{tx.plan_name}</span></td>
                    <td>
                      <span style={{
                        color: tx.status === 'completed' ? 'var(--success)' : (tx.status === 'pending' ? 'var(--warning)' : 'var(--danger)'),
                        fontWeight: 700
                      }}>
                        {tx.status?.toUpperCase()}
                      </span>
                    </td>
                    <td>{new Date(tx.created_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '4rem 2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '2.5rem',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: '2.25rem',
    fontWeight: 800,
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
  },
  refreshBtn: {
    background: 'rgba(99,102,241,0.1)',
    border: '1px solid rgba(99,102,241,0.2)',
    color: '#a5b4fc',
    padding: '0.6rem 1.2rem',
    borderRadius: 'var(--radius-sm)',
    fontWeight: 600,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  errorAlert: {
    background: 'rgba(244,63,94,0.1)',
    border: '1px solid rgba(244,63,94,0.2)',
    padding: '1rem',
    borderRadius: 'var(--radius-sm)',
    color: '#fda4af',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
  },
  statsRow: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1.5rem',
  },
  statCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '1.25rem',
    padding: '1.75rem',
  },
  statIconWrapper: {
    background: 'var(--bg-tertiary)',
    padding: '0.75rem',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statInfo: {
    display: 'flex',
    flexDirection: 'column',
  },
  statVal: {
    fontSize: '1.75rem',
    fontWeight: 800,
    color: 'white',
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  distributionRow: {
    display: 'flex',
    gap: '0.5rem',
    fontSize: '0.85rem',
    fontWeight: 700,
    color: 'white',
  },
  tableCard: {
    padding: '1.75rem',
  },
  tableTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
    marginBottom: '1.25rem',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    fontSize: '0.875rem',
  },
  inlineSelect: {
    padding: '0.2rem 0.5rem',
    background: 'var(--bg-primary)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    color: 'white',
    width: '110px',
  },
  actionCell: {
    display: 'flex',
    gap: '0.5rem',
  },
  actionBtnEdit: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '0.3rem',
    borderRadius: '4px',
    transition: 'color 0.2s',
  },
  actionBtnDelete: {
    background: 'none',
    border: 'none',
    color: 'var(--danger)',
    cursor: 'pointer',
    padding: '0.3rem',
    borderRadius: '4px',
    transition: 'color 0.2s',
  },
  actionBtnSuccess: {
    background: 'rgba(16,185,129,0.1)',
    border: '1px solid rgba(16,185,129,0.2)',
    color: '#34d399',
    cursor: 'pointer',
    padding: '0.3rem',
    borderRadius: '4px',
  },
  actionBtnCancel: {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    padding: '0.3rem',
    borderRadius: '4px',
  }
};
const globalTableStyles = `
table tr {
  border-bottom: 1px solid var(--border-color);
}
table th {
  padding: 0.75rem 1rem;
  color: var(--text-secondary);
  font-weight: 600;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
table td {
  padding: 1rem;
  vertical-align: middle;
}
table tbody tr:hover {
  background-color: rgba(255, 255, 255, 0.02);
}
`;
if (typeof document !== 'undefined') {
  const styleEl = document.createElement('style');
  styleEl.textContent = globalTableStyles;
  document.head.appendChild(styleEl);
}
