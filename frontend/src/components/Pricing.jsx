import React, { useState, useEffect } from 'react';
import { Check, ShieldAlert, Sparkles, CreditCard, X } from 'lucide-react';

export default function Pricing({ user, token, setView, refreshProfile }) {
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [razorpayConfig, setRazorpayConfig] = useState({ keyId: '', isMock: true });
  
  // Custom Simulator Modal State
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulatorDetails, setSimulatorDetails] = useState(null);

  // Load Razorpay config on mount
  useEffect(() => {
    if (user && token) {
      fetch('http://localhost:5000/api/payments/config', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => setRazorpayConfig(data))
      .catch(err => console.error('Error fetching payment config:', err));
    }
  }, [user, token]);

  // Helper to load external script
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleCheckout = async (planName) => {
    if (!user) {
      setView('auth');
      return;
    }

    setLoadingPlan(planName);

    try {
      // 1. Create order on backend
      const orderResponse = await fetch('http://localhost:5000/api/payments/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ planName })
      });

      const orderData = await orderResponse.json();
      if (!orderResponse.ok) {
        throw new Error(orderData.error || 'Failed to create order.');
      }

      // Check if sandbox mock mode
      if (orderData.isMock) {
        setSimulatorDetails({
          planName,
          orderId: orderData.orderId,
          amount: orderData.amount / 100,
          currency: orderData.currency
        });
        setShowSimulator(true);
        setLoadingPlan(null);
        return;
      }

      // 2. Real Razorpay checkout flow
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error('Razorpay SDK failed to load. Are you connected to the internet?');
      }

      const options = {
        key: razorpayConfig.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'SaaSify Utility Platform',
        description: `Upgrade to ${planName.toUpperCase()} Plan`,
        order_id: orderData.orderId,
        handler: async (response) => {
          try {
            // Verify payment on backend
            const verifyRes = await fetch('http://localhost:5000/api/payments/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                isMock: false
              })
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok) throw new Error(verifyData.error);

            alert(`Payment Success! Your plan is now ${planName.toUpperCase()}.`);
            refreshProfile();
            setView('dashboard');
          } catch (verErr) {
            alert(`Payment verification failed: ${verErr.message}`);
          }
        },
        prefill: {
          name: user.name,
          email: user.email
        },
        theme: {
          color: '#6366f1'
        }
      };

      const rzpWindow = new window.Razorpay(options);
      rzpWindow.open();

    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setLoadingPlan(null);
    }
  };

  const handleSimulatePayment = async (approve) => {
    if (!approve) {
      setShowSimulator(false);
      return;
    }

    try {
      const verifyRes = await fetch('http://localhost:5000/api/payments/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          razorpay_order_id: simulatorDetails.orderId,
          razorpay_payment_id: `pay_mock_${Math.random().toString(36).substr(2, 9)}`,
          razorpay_signature: 'mock_sig',
          isMock: true
        })
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error);

      alert(`[Simulation Success] Subscription upgraded to ${simulatorDetails.planName.toUpperCase()}!`);
      setShowSimulator(false);
      refreshProfile();
      setView('dashboard');
    } catch (err) {
      alert(`Simulation verification error: ${err.message}`);
    }
  };

  const plans = [
    {
      name: "Free",
      price: "₹0",
      description: "Ideal for basic usage evaluation",
      features: [
        "5 API calls per day limit",
        "Access to Sandbox API Ping",
        "Public endpoints access",
        "Standard community forum"
      ],
      cta: "Current Plan",
      color: "var(--text-secondary)",
      accent: "rgba(148, 163, 184, 0.1)",
      badgeClass: "badge-free"
    },
    {
      name: "Pro",
      price: "₹499",
      period: "/month",
      description: "Perfect for content creators & developers",
      features: [
        "50 API calls per day limit",
        "Includes SEO Content Analyzer",
        "Access to Sandbox API Ping",
        "Email support response (24 hrs)",
        "Advanced suggestions report"
      ],
      cta: "Upgrade to Pro",
      color: "var(--accent-primary)",
      accent: "rgba(99, 102, 241, 0.1)",
      badgeClass: "badge-pro",
      popular: true
    },
    {
      name: "Premium",
      price: "₹1499",
      period: "/month",
      description: "Full suite for enterprise development",
      features: [
        "500 API calls per day limit",
        "Includes SEO Content Analyzer",
        "Includes AI Document Classifier",
        "Developer API Keys Generator",
        "Priority email & chat support",
        "Commercial usage rights"
      ],
      cta: "Upgrade to Premium",
      color: "var(--accent-secondary)",
      accent: "rgba(236, 72, 153, 0.1)",
      badgeClass: "badge-premium"
    }
  ];

  return (
    <div style={styles.container} className="animate-fade-in">
      <div style={styles.header}>
        <h1 style={styles.title}>Flexible Billing Plans</h1>
        <p style={styles.subtitle}>Choose the plan that suits your scale. Upgrade or downgrade anytime.</p>
      </div>

      <div style={styles.grid}>
        {plans.map((p, idx) => {
          const isCurrent = user && user.plan_name?.toLowerCase() === p.name.toLowerCase();
          const isFreeTier = p.name.toLowerCase() === 'free';
          
          return (
            <div 
              key={idx} 
              className="glass-card" 
              style={{
                ...styles.planCard,
                ...(p.popular ? styles.popularCard : {}),
                borderColor: isCurrent ? p.color : 'var(--border-color)'
              }}
            >
              {p.popular && <div style={styles.popularBadge}>Most Popular</div>}
              
              <div style={styles.planHeader}>
                <div style={styles.planNameRow}>
                  <h3 style={styles.planName}>{p.name}</h3>
                  <span className={`badge ${p.badgeClass}`}>{p.name}</span>
                </div>
                <div style={styles.priceRow}>
                  <span style={styles.price}>{p.price}</span>
                  {p.period && <span style={styles.period}>{p.period}</span>}
                </div>
                <p style={styles.planDesc}>{p.description}</p>
              </div>

              <hr style={styles.divider} />

              <ul style={styles.featuresList}>
                {p.features.map((feat, fidx) => (
                  <li key={fidx} style={styles.featureItem}>
                    <Check size={18} color={p.color} style={{ flexShrink: 0 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <button 
                className="btn"
                style={{
                  ...styles.ctaBtn,
                  background: isCurrent ? 'var(--bg-tertiary)' : (p.popular ? 'linear-gradient(135deg, var(--accent-primary) 0%, #4f46e5 100%)' : 'none'),
                  color: isCurrent ? 'var(--text-muted)' : 'var(--text-primary)',
                  border: isCurrent ? '1px solid var(--border-color)' : `1px solid ${p.color}`,
                  cursor: (isCurrent || isFreeTier) ? 'default' : 'pointer'
                }}
                onClick={() => {
                  if (isCurrent || isFreeTier) return;
                  handleCheckout(p.name);
                }}
                disabled={loadingPlan === p.name}
              >
                {loadingPlan === p.name ? 'Contacting Bank...' : isCurrent ? 'Current Active Tier' : p.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Payment Simulator Dialog Modal */}
      {showSimulator && (
        <div style={styles.modalOverlay}>
          <div className="glass-card" style={styles.modalCard}>
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <CreditCard size={24} color="var(--accent-primary)" />
                <h3 style={styles.modalTitle}>Razorpay Payment Sandbox</h3>
              </div>
              <button style={styles.closeBtn} onClick={() => handleSimulatePayment(false)}>
                <X size={20} />
              </button>
            </div>
            
            <div style={styles.modalBody}>
              <div style={styles.alertBox}>
                <ShieldAlert size={20} color="var(--warning)" style={{ flexShrink: 0 }} />
                <span>
                  <strong>Sandbox Mode:</strong> Real Razorpay API Keys were not detected. We have spawned this simulator so you can test database upgrades and payment logs without setting up credentials.
                </span>
              </div>

              <div style={styles.receiptDetails}>
                <div style={styles.detailRow}>
                  <span>Plan Subscribing:</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
                    {simulatorDetails.planName.toUpperCase()}
                  </span>
                </div>
                <div style={styles.detailRow}>
                  <span>Order Reference ID:</span>
                  <code style={styles.code}>{simulatorDetails.orderId}</code>
                </div>
                <div style={styles.detailRow}>
                  <span>Amount to Bill:</span>
                  <span style={{ fontWeight: 700 }}>
                    {simulatorDetails.currency} {simulatorDetails.amount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            <div style={styles.modalActions}>
              <button className="btn btn-secondary" onClick={() => handleSimulatePayment(false)}>
                Cancel / Decline
              </button>
              <button className="btn btn-primary" onClick={() => handleSimulatePayment(true)}>
                Authorize Simulated Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: '1100px',
    margin: '0 auto',
    padding: '4rem 2rem',
  },
  header: {
    textAlign: 'center',
    marginBottom: '4rem',
  },
  title: {
    fontSize: '2.5rem',
    fontWeight: 800,
    marginBottom: '0.75rem',
  },
  subtitle: {
    color: 'var(--text-secondary)',
    fontSize: '1.1rem',
    maxWidth: '600px',
    margin: '0 auto',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '2rem',
    alignItems: 'stretch',
  },
  planCard: {
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    padding: '2.5rem 2rem',
    justifyContent: 'space-between',
  },
  popularCard: {
    transform: 'scale(1.03)',
    background: 'linear-gradient(to bottom, #111726, #161e33)',
    boxShadow: '0 10px 40px rgba(99, 102, 241, 0.1)',
  },
  popularBadge: {
    position: 'absolute',
    top: '-14px',
    left: '50%',
    transform: 'translateX(-50%)',
    background: 'var(--accent-primary)',
    color: 'white',
    padding: '0.25rem 1rem',
    borderRadius: '20px',
    fontSize: '0.75rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  planHeader: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  planNameRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  planName: {
    fontSize: '1.5rem',
    fontWeight: 800,
  },
  priceRow: {
    display: 'flex',
    alignItems: 'baseline',
    gap: '0.2rem',
    margin: '1rem 0 0.5rem 0',
  },
  price: {
    fontSize: '2.75rem',
    fontWeight: 800,
    color: 'white',
  },
  period: {
    color: 'var(--text-secondary)',
    fontSize: '1rem',
  },
  planDesc: {
    color: 'var(--text-secondary)',
    fontSize: '0.875rem',
    minHeight: '40px',
  },
  divider: {
    border: 'none',
    borderBottom: '1px solid var(--border-color)',
    margin: '1.5rem 0',
  },
  featuresList: {
    listStyle: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
    marginBottom: '2.5rem',
    flexGrow: 1,
  },
  featureItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
  },
  ctaBtn: {
    width: '100%',
    padding: '0.85rem',
    fontSize: '0.95rem',
  },
  // Modal Styles
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(5, 7, 12, 0.85)',
    zIndex: 1000,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
  },
  modalCard: {
    maxWidth: '500px',
    width: '100%',
    padding: '2rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: '1.25rem',
    fontWeight: 700,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
  },
  modalBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.25rem',
  },
  alertBox: {
    display: 'flex',
    gap: '0.75rem',
    background: 'rgba(245, 158, 11, 0.08)',
    border: '1px solid rgba(245, 158, 11, 0.2)',
    padding: '1rem',
    borderRadius: 'var(--radius-sm)',
    fontSize: '0.875rem',
    color: '#fde68a',
    lineHeight: 1.4,
  },
  receiptDetails: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '1.25rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.75rem',
  },
  detailRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
  },
  code: {
    background: 'rgba(0,0,0,0.2)',
    padding: '0.1rem 0.4rem',
    borderRadius: '4px',
    color: 'var(--text-primary)',
  },
  modalActions: {
    display: 'flex',
    gap: '1rem',
    justifyContent: 'flex-end',
    marginTop: '0.5rem',
  }
};
