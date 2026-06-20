import React, { useState } from 'react';
import { 
  BarChart2, ShieldAlert, Key, Search, FileText, Lock, 
  Terminal, CheckCircle, Copy, AlertCircle, RefreshCw, Clock
} from 'lucide-react';

export default function Dashboard({ user, token, apiUsage, recentTransactions, refreshProfile, setView }) {
  const [activeTab, setActiveTab] = useState('console');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Sandbox API State
  const [sandboxInput, setSandboxInput] = useState('');
  const [sandboxOutput, setSandboxOutput] = useState(null);

  // SEO Analyzer State
  const [seoUrl, setSeoUrl] = useState('');
  const [seoContent, setSeoContent] = useState('');
  const [seoResult, setSeoResult] = useState(null);

  // Document Metadata State
  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState('application/pdf');
  const [docResult, setDocResult] = useState(null);

  // API Key Manager State
  const [apiKeyResult, setApiKeyResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const plan = (user.plan_name || 'free').toLowerCase();
  const limits = { free: 5, pro: 50, premium: 500 };
  const currentLimit = limits[plan] || 5;
  const usagePercentage = Math.min(100, (apiUsage.request_count / currentLimit) * 100);

  const executeSandbox = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:5000/api/saas/sandbox-ping', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ input: sandboxInput })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSandboxOutput(data);
      refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const executeSeo = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:5000/api/saas/seo-analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ url: seoUrl, content: seoContent })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSeoResult(data);
      refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const executeMetadata = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:5000/api/saas/metadata-extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ fileName: docName, fileType: docType })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setDocResult(data);
      refreshProfile();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateApiKey = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('http://localhost:5000/api/saas/api-key', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setApiKeyResult(data.apiKey);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderGatedOverlay = (requiredTier) => (
    <div style={styles.gatedOverlay}>
      <Lock size={48} color="var(--danger)" />
      <h3 style={styles.gatedTitle}>{requiredTier} Tier Required</h3>
      <p style={styles.gatedSubtitle}>This advanced endpoint tool is locked under your current {plan.toUpperCase()} plan.</p>
      <button className="btn btn-primary" onClick={() => setView('pricing')}>
        Upgrade Subscription
      </button>
    </div>
  );

  return (
    <div style={styles.dashboardLayout} className="animate-fade-in">
      {/* Sidebar Navigation */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <span style={styles.sidebarTitle}>Developer Console</span>
        </div>
        
        <nav style={styles.sidebarNav}>
          <button 
            style={{...styles.sidebarBtn, ...(activeTab === 'console' ? styles.activeSidebarBtn : {})}}
            onClick={() => { setActiveTab('console'); setError(null); }}
          >
            <BarChart2 size={18} />
            Console Dashboard
          </button>

          <button 
            style={{...styles.sidebarBtn, ...(activeTab === 'sandbox' ? styles.activeSidebarBtn : {})}}
            onClick={() => { setActiveTab('sandbox'); setError(null); }}
          >
            <Terminal size={18} />
            Sandbox API Ping
          </button>

          <button 
            style={{...styles.sidebarBtn, ...(activeTab === 'seo' ? styles.activeSidebarBtn : {})}}
            onClick={() => { setActiveTab('seo'); setError(null); }}
          >
            <Search size={18} />
            SEO Keyword Analyzer
            {plan === 'free' && <Lock size={12} style={{marginLeft: 'auto'}} />}
          </button>

          <button 
            style={{...styles.sidebarBtn, ...(activeTab === 'metadata' ? styles.activeSidebarBtn : {})}}
            onClick={() => { setActiveTab('metadata'); setError(null); }}
          >
            <FileText size={18} />
            AI Document Classifier
            {plan !== 'premium' && <Lock size={12} style={{marginLeft: 'auto'}} />}
          </button>

          <button 
            style={{...styles.sidebarBtn, ...(activeTab === 'apikey' ? styles.activeSidebarBtn : {})}}
            onClick={() => { setActiveTab('apikey'); setError(null); }}
          >
            <Key size={18} />
            API Key Manager
            {plan !== 'premium' && <Lock size={12} style={{marginLeft: 'auto'}} />}
          </button>
        </nav>
      </aside>

      {/* Main Panel Content */}
      <main style={styles.panelContent}>
        {error && (
          <div style={styles.alertError}>
            <AlertCircle size={20} />
            <span>{error}</span>
          </div>
        )}

        {/* 1. OVERVIEW CONSOLE DASHBOARD */}
        {activeTab === 'console' && (
          <div style={styles.tabContent}>
            <div style={styles.panelHeader}>
              <h2>Console Overview</h2>
              <button style={styles.refreshBtn} onClick={refreshProfile} title="Sync Account Profile">
                <RefreshCw size={16} />
                Sync
              </button>
            </div>

            <div style={styles.statsGrid}>
              <div className="glass-card" style={styles.statCard}>
                <span style={styles.statLabel}>Active Subscription</span>
                <span className={`badge badge-${plan}`} style={{ marginTop: '0.5rem', alignSelf: 'flex-start' }}>
                  {user.plan_name}
                </span>
                <p style={styles.statSub}>Status: <span style={{color: 'var(--success)', fontWeight: 700}}>{user.sub_status?.toUpperCase()}</span></p>
              </div>

              <div className="glass-card" style={styles.statCard}>
                <div style={styles.quotaHeader}>
                  <span style={styles.statLabel}>Daily API Quota Usage</span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {apiUsage.request_count} / {currentLimit} calls
                  </span>
                </div>
                
                {/* Progress bar container */}
                <div style={styles.progressBarBg}>
                  <div style={{...styles.progressBarFill, width: `${usagePercentage}%`, backgroundColor: usagePercentage > 85 ? 'var(--danger)' : 'var(--accent-primary)'}} />
                </div>
                
                <span style={styles.statSub}>Resets daily at UTC midnight</span>
              </div>
            </div>

            {plan !== 'premium' && (
              <div style={styles.upgradeBanner}>
                <Sparkles size={20} color="var(--warning)" />
                <div style={{ flexGrow: 1 }}>
                  <h4 style={{ fontWeight: 700 }}>Unlock Full API Capabilities</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Upgrade to Premium to unlock custom API keys generation, metadata extractors, and get 500 requests daily.
                  </p>
                </div>
                <button className="btn btn-primary" onClick={() => setView('pricing')} style={{ padding: '0.5rem 1rem' }}>
                  Upgrade
                </button>
              </div>
            )}

            <div className="glass-card" style={styles.historyCard}>
              <h3 style={{ marginBottom: '1.25rem' }}>Recent Subscription Payments</h3>
              {recentTransactions.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '1.5rem 0' }}>
                  No transaction records found.
                </p>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Amount</th>
                        <th>Billed Tier</th>
                        <th>Billing Status</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentTransactions.map((tx, index) => (
                        <tr key={index}>
                          <td><code>{tx.order_id}</code></td>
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
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. SANDBOX API PING */}
        {activeTab === 'sandbox' && (
          <div style={styles.tabContent}>
            <div style={styles.panelHeader}>
              <h2>Sandbox API Ping</h2>
              <span className="badge badge-free">ALL TIERS</span>
            </div>

            <p style={styles.tabDesc}>
              A playground route (`POST /api/saas/sandbox-ping`) that processes text inputs and returns metadata diagnostics.
            </p>

            <div className="glass-card">
              <form onSubmit={executeSandbox} style={styles.dashboardForm}>
                <div className="form-group">
                  <label htmlFor="sandbox-input">Payload Input Text</label>
                  <input 
                    id="sandbox-input"
                    type="text" 
                    placeholder="Enter payload string here..." 
                    className="form-input" 
                    value={sandboxInput}
                    onChange={(e) => setSandboxInput(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" style={{alignSelf: 'flex-start'}} disabled={loading}>
                  {loading ? 'Executing request...' : 'Call Sandbox Ping API'}
                </button>
              </form>

              {sandboxOutput && (
                <div style={styles.jsonOutputContainer}>
                  <div style={styles.jsonHeader}>
                    <span>Response Payload (JSON)</span>
                    <button style={styles.copyBtn} onClick={() => copyToClipboard(JSON.stringify(sandboxOutput, null, 2))}>
                      {copied ? <CheckCircle size={16} color="var(--success)" /> : <Copy size={16} />}
                      <span>{copied ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <pre style={styles.preCode}>
                    <code>{JSON.stringify(sandboxOutput, null, 2)}</code>
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. SEO CONTENT ANALYZER (PRO / PREMIUM) */}
        {activeTab === 'seo' && (
          <div style={{...styles.tabContent, position: 'relative', minHeight: '60vh'}}>
            {plan === 'free' && renderGatedOverlay('Pro')}
            
            <div style={styles.panelHeader}>
              <h2>SEO Keyword & Content Analyzer</h2>
              <span className="badge badge-pro">PRO / PREMIUM</span>
            </div>

            <p style={styles.tabDesc}>
              Leverage crawler diagnostics (`POST /api/saas/seo-analyze`) to extract search density profiles and readability scores.
            </p>

            <div className="glass-card">
              <form onSubmit={executeSeo} style={styles.dashboardForm}>
                <div className="form-group">
                  <label htmlFor="seo-url">Target Website URL (Optional)</label>
                  <input 
                    id="seo-url"
                    type="url" 
                    placeholder="https://example.com" 
                    className="form-input"
                    value={seoUrl}
                    onChange={(e) => setSeoUrl(e.target.value)}
                  />
                </div>
                
                <div className="form-group">
                  <label htmlFor="seo-text">Raw Text Content to Analyze</label>
                  <textarea 
                    id="seo-text"
                    rows={6}
                    placeholder="Paste article body or meta blocks here..." 
                    className="form-input"
                    style={{resize: 'vertical'}}
                    value={seoContent}
                    onChange={(e) => setSeoContent(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary" style={{alignSelf: 'flex-start'}} disabled={loading}>
                  {loading ? 'Crawling content...' : 'Analyze SEO Properties'}
                </button>
              </form>

              {seoResult && (
                <div style={styles.seoResultGrid}>
                  <div style={styles.seoMetrics}>
                    <div style={styles.metricItem}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>SEO Quality Score</span>
                      <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--success)' }}>{seoResult.seoScore}/100</span>
                    </div>
                    <div style={styles.metricItem}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Readability Index</span>
                      <span style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{seoResult.readabilityScore}</span>
                    </div>
                    <div style={styles.metricItem}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Word Density Count</span>
                      <span style={{ fontSize: '2rem', fontWeight: 800 }}>{seoResult.wordCount}</span>
                    </div>
                  </div>

                  <div style={styles.suggestionsBox}>
                    <h4 style={{fontWeight: 700, marginBottom: '0.5rem'}}>Crawler Optimizations Recommendations</h4>
                    <ul style={styles.suggestionList}>
                      {seoResult.suggestions.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div style={styles.keywordSection}>
                    <h4 style={{fontWeight: 700, marginBottom: '0.5rem'}}>Keyword Density Extraction</h4>
                    <div style={styles.tagWrapper}>
                      {Object.entries(seoResult.keywordDensity).map(([kw, density], idx) => (
                        <span key={idx} style={styles.tag}>
                          <strong>{kw}</strong>: {density}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. AI DOCUMENT CLASSIFIER (PREMIUM) */}
        {activeTab === 'metadata' && (
          <div style={{...styles.tabContent, position: 'relative', minHeight: '60vh'}}>
            {plan !== 'premium' && renderGatedOverlay('Premium')}
            
            <div style={styles.panelHeader}>
              <h2>AI Document Metadata Classifier</h2>
              <span className="badge badge-premium">PREMIUM ONLY</span>
            </div>

            <p style={styles.tabDesc}>
              Cryptographic analyzer (`POST /api/saas/metadata-extract`) to inspect document layout limits, threats, and metadata properties.
            </p>

            <div className="glass-card">
              <form onSubmit={executeMetadata} style={styles.dashboardForm}>
                <div style={styles.formRow}>
                  <div className="form-group" style={{flex: 1}}>
                    <label htmlFor="file-name">Document File Name</label>
                    <input 
                      id="file-name"
                      type="text" 
                      placeholder="financial_report.pdf" 
                      className="form-input"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{width: '200px'}}>
                    <label htmlFor="file-type">MIME Classifier</label>
                    <select 
                      id="file-type"
                      className="form-input"
                      style={{background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', height: '43px'}}
                      value={docType}
                      onChange={(e) => setDocType(e.target.value)}
                    >
                      <option value="application/pdf">PDF File</option>
                      <option value="application/vnd.openxmlformats-officedocument.wordprocessingml.document">Word Doc</option>
                      <option value="image/png">PNG Image</option>
                      <option value="text/csv">CSV Dataset</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn-primary" style={{alignSelf: 'flex-start'}} disabled={loading}>
                  {loading ? 'Running AI Engine...' : 'Extract Document Insights'}
                </button>
              </form>

              {docResult && (
                <div style={styles.docInsightsWrapper}>
                  <h3 style={{fontSize: '1.1rem', fontWeight: 700}}>Analysis Output: {docResult.documentName}</h3>
                  <div style={styles.insightsGrid}>
                    <div style={styles.insightCell}>
                      <span>File Size:</span>
                      <strong>{docResult.size}</strong>
                    </div>
                    <div style={styles.insightCell}>
                      <span>Author Signature:</span>
                      <strong>{docResult.author}</strong>
                    </div>
                    <div style={styles.insightCell}>
                      <span>Simulated Creation Date:</span>
                      <strong>{docResult.createdDate}</strong>
                    </div>
                    <div style={styles.insightCell}>
                      <span>Estimate Reading Duration:</span>
                      <strong>{docResult.readingTimeMinutes} mins</strong>
                    </div>
                    <div style={styles.insightCell}>
                      <span>Language Node:</span>
                      <strong>{docResult.dataInsights.detectedLanguage}</strong>
                    </div>
                    <div style={styles.insightCell}>
                      <span>Malware Scan:</span>
                      <span style={{color: 'var(--success)', fontWeight: 700}}>{docResult.securityVerification.malwareCheck}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. API KEY MANAGER (PREMIUM) */}
        {activeTab === 'apikey' && (
          <div style={{...styles.tabContent, position: 'relative', minHeight: '60vh'}}>
            {plan !== 'premium' && renderGatedOverlay('Premium')}
            
            <div style={styles.panelHeader}>
              <h2>Developer API Keys</h2>
              <span className="badge badge-premium">PREMIUM ONLY</span>
            </div>

            <p style={styles.tabDesc}>
              Generate client developer tokens (`POST /api/saas/api-key`) to integrate SaaSify endpoint queries into automated cron workflows.
            </p>

            <div className="glass-card" style={styles.apiKeyCard}>
              <div style={styles.keyCardIcon}>
                <Key size={32} color="var(--accent-secondary)" />
              </div>
              <h3 style={{fontWeight: 700}}>Create Production API Secret Keys</h3>
              <p style={{color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '400px', textAlign: 'center'}}>
                These keys have root authorization access to fetch queries on behalf of your active platform profile.
              </p>

              <button className="btn btn-primary" onClick={generateApiKey} disabled={loading} style={{marginTop: '0.5rem'}}>
                {loading ? 'Generating Secrets...' : 'Generate New Live Key'}
              </button>

              {apiKeyResult && (
                <div style={styles.apiKeyResultBox}>
                  <label style={{fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-secondary)'}}>YOUR API SECRET KEY (SAVE THIS SOMEWHERE SAFE)</label>
                  <div style={styles.keyCopyRow}>
                    <code style={styles.keyString}>{apiKeyResult}</code>
                    <button style={styles.copyKeyBtn} onClick={() => copyToClipboard(apiKeyResult)}>
                      {copied ? <CheckCircle size={18} color="var(--success)" /> : <Copy size={18} />}
                      <span>{copied ? 'Copied!' : 'Copy Key'}</span>
                    </button>
                  </div>
                  <span style={{fontSize: '0.75rem', color: 'var(--danger)'}}>* Warning: This key will not be displayed again for security security reasons.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  dashboardLayout: {
    display: 'flex',
    minHeight: '85vh',
    width: '100%',
    maxWidth: '1300px',
    margin: '0 auto',
    padding: '2rem 1rem',
    gap: '2rem',
  },
  sidebar: {
    width: '260px',
    flexShrink: 0,
    background: 'rgba(17, 23, 38, 0.5)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '1.5rem 1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  sidebarHeader: {
    paddingBottom: '1rem',
    borderBottom: '1px solid var(--border-color)',
  },
  sidebarTitle: {
    fontWeight: 700,
    fontSize: '0.95rem',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--text-secondary)',
  },
  sidebarNav: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  sidebarBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    padding: '0.8rem 1rem',
    borderRadius: 'var(--radius-sm)',
    fontWeight: 600,
    fontSize: '0.9rem',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.2s ease',
    width: '100%',
  },
  activeSidebarBtn: {
    background: 'rgba(99, 102, 241, 0.15)',
    color: '#a5b4fc',
    borderLeft: '3px solid var(--accent-primary)',
  },
  panelContent: {
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    overflow: 'hidden',
  },
  tabContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  panelHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshBtn: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    borderRadius: 'var(--radius-sm)',
    padding: '0.5rem 1rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
    fontSize: '0.85rem',
    fontWeight: 600,
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1.5rem',
  },
  statCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: '0.875rem',
    color: 'var(--text-secondary)',
    fontWeight: 600,
  },
  statSub: {
    fontSize: '0.8rem',
    color: 'var(--text-muted)',
    marginTop: '0.5rem',
  },
  quotaHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  progressBarBg: {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '9999px',
    height: '10px',
    width: '100%',
    overflow: 'hidden',
    marginTop: '0.5rem',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: '9999px',
    transition: 'width 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  upgradeBanner: {
    background: 'linear-gradient(to right, rgba(245, 158, 11, 0.08) 0%, rgba(99, 102, 241, 0.08) 100%)',
    border: '1px solid rgba(245, 158, 11, 0.2)',
    borderRadius: 'var(--radius-md)',
    padding: '1.25rem',
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  historyCard: {
    padding: '1.75rem',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    fontSize: '0.875rem',
  },
  tabDesc: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    lineHeight: 1.5,
  },
  dashboardForm: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  jsonOutputContainer: {
    marginTop: '2rem',
    background: 'rgba(5, 7, 12, 0.6)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    overflow: 'hidden',
  },
  jsonHeader: {
    background: 'rgba(0,0,0,0.2)',
    padding: '0.75rem 1rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    borderBottom: '1px solid var(--border-color)',
  },
  preCode: {
    padding: '1.25rem',
    overflowX: 'auto',
    margin: 0,
  },
  copyBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.8rem',
  },
  // Gated Overlay Styles
  gatedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backdropFilter: 'blur(8px)',
    backgroundColor: 'rgba(9, 13, 22, 0.85)',
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '1rem',
    borderRadius: 'var(--radius-md)',
    textAlign: 'center',
    padding: '2rem',
    border: '1px solid var(--border-color)',
  },
  gatedTitle: {
    fontSize: '1.5rem',
    fontWeight: 800,
    marginTop: '0.5rem',
  },
  gatedSubtitle: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    maxWidth: '400px',
    marginBottom: '1rem',
  },
  alertError: {
    background: 'rgba(244, 63, 94, 0.1)',
    border: '1px solid rgba(244, 63, 94, 0.2)',
    padding: '0.75rem 1rem',
    borderRadius: 'var(--radius-sm)',
    color: '#fda4af',
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.875rem',
  },
  seoResultGrid: {
    marginTop: '2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    animation: 'fadeIn 0.3s ease forwards',
  },
  seoMetrics: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '1rem',
  },
  metricItem: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.25rem',
  },
  suggestionsBox: {
    background: 'rgba(99,102,241,0.03)',
    border: '1px solid rgba(99,102,241,0.1)',
    borderRadius: 'var(--radius-sm)',
    padding: '1.5rem',
  },
  suggestionList: {
    listStyleType: 'disc',
    paddingLeft: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    marginTop: '0.5rem',
  },
  keywordSection: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '1.5rem',
  },
  tagWrapper: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.5rem',
    marginTop: '0.75rem',
  },
  tag: {
    background: 'rgba(0,0,0,0.2)',
    border: '1px solid var(--border-color)',
    borderRadius: '4px',
    padding: '0.25rem 0.6rem',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  formRow: {
    display: 'flex',
    gap: '1rem',
  },
  docInsightsWrapper: {
    marginTop: '2rem',
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
    animation: 'fadeIn 0.3s ease forwards',
  },
  insightsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1rem',
  },
  insightCell: {
    background: 'rgba(0,0,0,0.15)',
    padding: '1rem',
    borderRadius: '4px',
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
  },
  apiKeyCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1rem',
    padding: '3rem 2rem',
  },
  keyCardIcon: {
    background: 'rgba(236,72,153,0.1)',
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  apiKeyResultBox: {
    marginTop: '1.5rem',
    width: '100%',
    background: 'rgba(5,7,12,0.6)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  keyCopyRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    background: 'rgba(0,0,0,0.2)',
    padding: '0.75rem 1rem',
    borderRadius: '4px',
    overflow: 'hidden',
  },
  keyString: {
    fontFamily: 'monospace',
    color: '#fbcfe8',
    flexGrow: 1,
    overflowX: 'auto',
  },
  copyKeyBtn: {
    background: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    color: 'var(--text-primary)',
    borderRadius: '4px',
    padding: '0.4rem 0.8rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: '0.4rem',
    fontSize: '0.8rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  }
};
