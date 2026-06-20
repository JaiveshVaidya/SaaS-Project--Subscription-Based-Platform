import React from 'react';
import { Shield, Key, Search, FileText, CheckCircle2, ChevronRight } from 'lucide-react';

export default function Home({ setView, user }) {
  const features = [
    {
      icon: <Search size={28} color="#6366f1" />,
      title: "SEO Content Analyzer",
      description: "Optimize keywords, compute readability index, and receive active search ranking guidelines instantly.",
      tier: "Pro & Premium"
    },
    {
      icon: <FileText size={28} color="#ec4899" />,
      title: "AI Document Classifier",
      description: "Extract deep cryptographic metadata, language metrics, reading limits, and threat scans from documents.",
      tier: "Premium Only"
    },
    {
      icon: <Key size={28} color="#f59e0b" />,
      title: "Developer API Console",
      description: "Generate and deploy production-grade API keys to query SaaS metrics programmatically.",
      tier: "Premium Only"
    },
    {
      icon: <Shield size={28} color="#10b981" />,
      title: "Advanced Quota Limiting",
      description: "Flexible, secure JWT integration to manage rate limits and plan boundaries on endpoints.",
      tier: "All Plans"
    }
  ];

  return (
    <div style={styles.container} className="animate-fade-in">
      {/* Hero Section */}
      <section style={styles.hero}>
        <div style={styles.glow} />
        <h1 style={styles.heroTitle}>
          Supercharge Your Product Workflow with <span style={{color: 'var(--accent-primary)'}}>SaaSify</span>
        </h1>
        <p style={styles.heroSubtitle}>
          Get access to high-performance SEO indexing, document metadata audit engines, and custom developer API integrations inside one unified platform.
        </p>

        <div style={styles.heroActions}>
          {user ? (
            <button className="btn btn-primary" onClick={() => setView('dashboard')}>
              Go to Developer Console
              <ChevronRight size={18} />
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setView('auth')}>
              Get Started for Free
              <ChevronRight size={18} />
            </button>
          )}
          <button className="btn btn-secondary" onClick={() => setView('pricing')}>
            View Subscription Plans
          </button>
        </div>
      </section>

      {/* Feature Grid */}
      <section style={styles.featuresSection}>
        <div style={styles.sectionHeader}>
          <h2 style={styles.sectionTitle}>Gated SaaS Utility Suite</h2>
          <p style={styles.sectionSubtitle}>Unlock advanced utilities structured across subscription tiers</p>
        </div>

        <div className="grid-2">
          {features.map((feat, index) => (
            <div key={index} className="glass-card" style={styles.featureCard}>
              <div style={styles.featureIconContainer}>
                {feat.icon}
                <span style={styles.featureTier}>{feat.tier}</span>
              </div>
              <h3 style={styles.featureTitle}>{feat.title}</h3>
              <p style={styles.featureDesc}>{feat.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Value Proposition */}
      <section style={styles.valueProp}>
        <div className="glass-card" style={styles.valueCard}>
          <h2 style={styles.valueTitle}>Why Developers Choose SaaSify</h2>
          <div style={styles.valueGrid}>
            <div style={styles.valueItem}>
              <CheckCircle2 color="#10b981" size={20} />
              <span>Full Razorpay Integration with live checkout sandbox.</span>
            </div>
            <div style={styles.valueItem}>
              <CheckCircle2 color="#10b981" size={20} />
              <span>Automatic daily API quotas enforcement.</span>
            </div>
            <div style={styles.valueItem}>
              <CheckCircle2 color="#10b981" size={20} />
              <span>Beautiful Admin console to monitor transactions and revenue.</span>
            </div>
            <div style={styles.valueItem}>
              <CheckCircle2 color="#10b981" size={20} />
              <span>Fully responsive, premium layout styled with Vanilla CSS.</span>
            </div>
          </div>
        </div>
      </section>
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
    gap: '6rem',
  },
  hero: {
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '1.5rem',
    position: 'relative',
    padding: '4rem 1rem',
  },
  glow: {
    position: 'absolute',
    width: '400px',
    height: '400px',
    background: 'radial-gradient(circle, var(--accent-glow) 0%, rgba(9,13,22,0) 70%)',
    top: '-50px',
    zIndex: -1,
  },
  heroTitle: {
    fontSize: '3.5rem',
    fontWeight: 800,
    lineHeight: 1.2,
    letterSpacing: '-0.03em',
    maxWidth: '850px',
  },
  heroSubtitle: {
    fontSize: '1.15rem',
    color: 'var(--text-secondary)',
    maxWidth: '650px',
    lineHeight: 1.6,
  },
  heroActions: {
    display: 'flex',
    gap: '1rem',
    marginTop: '1.5rem',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  featuresSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '3rem',
  },
  sectionHeader: {
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: '2rem',
    fontWeight: 700,
    marginBottom: '0.5rem',
  },
  sectionSubtitle: {
    color: 'var(--text-secondary)',
  },
  featureCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  featureIconContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  featureTier: {
    fontSize: '0.75rem',
    fontWeight: 700,
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border-color)',
    padding: '0.2rem 0.6rem',
    borderRadius: '4px',
    color: 'var(--text-secondary)',
  },
  featureTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
  },
  featureDesc: {
    color: 'var(--text-secondary)',
    fontSize: '0.95rem',
    lineHeight: 1.5,
  },
  valueProp: {
    width: '100%',
  },
  valueCard: {
    background: 'linear-gradient(135deg, rgba(17, 23, 38, 0.9) 0%, rgba(99, 102, 241, 0.05) 100%)',
    textAlign: 'center',
    padding: '3rem',
  },
  valueTitle: {
    fontSize: '1.75rem',
    fontWeight: 700,
    marginBottom: '2rem',
  },
  valueGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '1.5rem',
    maxWidth: '800px',
    margin: '0 auto',
    textAlign: 'left',
  },
  valueItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.95rem',
    color: 'var(--text-secondary)',
  }
};
