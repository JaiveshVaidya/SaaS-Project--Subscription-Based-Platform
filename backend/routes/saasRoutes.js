const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { db } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');

// Plan-specific limits configuration
const PLAN_LIMITS = {
  free: 5,
  pro: 50,
  premium: 500
};

// Middleware to enforce subscription limits
async function enforceQuota(req, res, next) {
  const userId = req.user.id;
  const plan = (req.user.plan_name || 'free').toLowerCase();
  const limit = PLAN_LIMITS[plan] || 5;
  const todayStr = new Date().toISOString().split('T')[0];

  try {
    let usages = await db.query('SELECT * FROM api_usages WHERE user_id = ?', [userId]);
    let usage;

    if (usages.length === 0) {
      await db.run('INSERT INTO api_usages (user_id, request_count, last_reset_date) VALUES (?, ?, ?)', [userId, 0, todayStr]);
      usage = { request_count: 0, last_reset_date: todayStr };
    } else {
      usage = usages[0];
      if (usage.last_reset_date !== todayStr) {
        await db.run('UPDATE api_usages SET request_count = 0, last_reset_date = ? WHERE user_id = ?', [todayStr, userId]);
        usage.request_count = 0;
        usage.last_reset_date = todayStr;
      }
    }

    if (usage.request_count >= limit) {
      return res.status(429).json({
        error: `Daily limit reached (${limit}/${limit} requests). Please upgrade your subscription plan for higher quotas.`,
        limit,
        currentCount: usage.request_count
      });
    }

    // Increment request count
    await db.run('UPDATE api_usages SET request_count = request_count + 1 WHERE user_id = ?', [userId]);
    req.quota = {
      limit,
      currentCount: usage.request_count + 1
    };
    next();

  } catch (error) {
    console.error('Quota checking error:', error);
    res.status(500).json({ error: 'Failed to verify subscription usage limits.' });
  }
}

// 1. Sandbox Ping - Available to ALL users (Free limit: 5/day)
router.post('/sandbox-ping', authenticateJWT, enforceQuota, (req, res) => {
  const { input } = req.body;
  const payload = input || 'Hello SaaSify';
  
  res.json({
    message: 'Sandbox ping successful!',
    timestamp: new Date().toISOString(),
    processedPayload: payload.toUpperCase(),
    quotaUsed: `${req.quota.currentCount}/${req.quota.limit}`
  });
});

// 2. SEO Content Analyzer - Requires PRO or PREMIUM
router.post('/seo-analyze', authenticateJWT, async (req, res, next) => {
  const planName = (req.user.plan_name || 'free').toLowerCase();
  
  if (planName === 'free') {
    return res.status(403).json({
      error: 'SEO Content Analyzer requires a Pro or Premium subscription. Please upgrade to continue.'
    });
  }
  next();
}, enforceQuota, (req, res) => {
  const { url, content } = req.body;

  if (!content && !url) {
    return res.status(400).json({ error: 'Please provide either a URL or raw text content to analyze.' });
  }

  // Simulate complex SEO analysis
  const text = content || `Simulating crawler fetching content from ${url}...`;
  const words = text.split(/\s+/).filter(w => w.length > 2);
  const wordCount = words.length;
  
  // Custom mock analytics scoring
  const keywords = ['seo', 'saas', 'marketing', 'code', 'react', 'api', 'development'];
  const keywordDensity = {};
  keywords.forEach(kw => {
    const matches = text.toLowerCase().match(new RegExp(`\\b${kw}\\b`, 'g')) || [];
    if (matches.length > 0) {
      keywordDensity[kw] = ((matches.length / Math.max(1, wordCount)) * 100).toFixed(2) + '%';
    }
  });

  const readabilityScore = Math.floor(Math.random() * 30) + 65; // Mock score between 65 and 95
  const seoScore = Math.floor(Math.random() * 20) + 78; // Mock score between 78 and 98

  res.json({
    url: url || 'Raw Input Text',
    seoScore,
    readabilityScore,
    wordCount,
    keywordDensity: Object.keys(keywordDensity).length > 0 ? keywordDensity : { generic: '1.2%' },
    suggestions: [
      seoScore < 85 ? 'Increase frequency of target keywords in headings.' : 'Keyword density looks optimal.',
      readabilityScore < 80 ? 'Split longer paragraphs into 2-3 sentences to improve mobile formatting.' : 'Readability index is excellent.',
      'Add descriptive ALT tags to all images.',
      'Ensure page load speed is under 2.0 seconds.'
    ],
    quotaUsed: `${req.quota.currentCount}/${req.quota.limit}`
  });
});

// 3. AI Metadata Extractor - Requires PREMIUM only
router.post('/metadata-extract', authenticateJWT, async (req, res, next) => {
  const planName = (req.user.plan_name || 'free').toLowerCase();
  
  if (planName !== 'premium') {
    return res.status(403).json({
      error: 'AI Metadata Extractor is a Premium-exclusive feature. Please upgrade to Premium.'
    });
  }
  next();
}, enforceQuota, (req, res) => {
  const { fileName, fileType } = req.body;

  if (!fileName) {
    return res.status(400).json({ error: 'Please provide a file name for metadata extraction.' });
  }

  const extension = fileName.split('.').pop().toLowerCase();
  const simulatedSize = Math.floor(Math.random() * 8500) + 1200; // in KB

  res.json({
    documentName: fileName,
    size: `${(simulatedSize / 1024).toFixed(2)} MB`,
    mimeType: fileType || `application/${extension}`,
    author: 'SaaSify Document Classifier',
    createdDate: new Date(Date.now() - 86400000 * 12).toISOString().split('T')[0], // 12 days ago
    securityVerification: {
      isEncrypted: false,
      malwareCheck: 'CLEAN',
      signatureValid: true
    },
    readingTimeMinutes: Math.ceil(simulatedSize / 350),
    dataInsights: {
      detectedLanguage: 'English',
      entityCount: Math.floor(Math.random() * 45) + 5,
      classificationConfidence: '98.7%'
    },
    quotaUsed: `${req.quota.currentCount}/${req.quota.limit}`
  });
});

// 4. API Key Generator - Requires PREMIUM only
router.post('/api-key', authenticateJWT, async (req, res) => {
  const planName = (req.user.plan_name || 'free').toLowerCase();
  
  if (planName !== 'premium') {
    return res.status(403).json({
      error: 'Developer API Key generation is restricted to Premium tier subscribers.'
    });
  }

  try {
    const key = `saas_live_${crypto.randomBytes(24).toString('hex')}`;
    res.json({
      message: 'Developer API key generated successfully.',
      apiKey: key,
      scope: 'full_access',
      expiresAt: 'Never Expires'
    });
  } catch (error) {
    console.error('API key generation error:', error);
    res.status(500).json({ error: 'Failed to generate developer API key.' });
  }
});

module.exports = router;
