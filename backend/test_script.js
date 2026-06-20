const { spawn } = require('child_process');
const http = require('http');

const PORT = 5001;
const BASE_URL = `http://localhost:${PORT}`;

// Helper to sleep
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

// HTTP Request Helper
function makeRequest(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const options = {
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };
    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve({ status: res.statusCode, body: parsed });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', err => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('\n==================================================');
  console.log(' STARTING AUTOMATED SaaS PLATFORM VERIFICATION');
  console.log('==================================================\n');

  let serverProcess;
  try {
    // 1. Boot Backend Server
    console.log('[Test] Spawning server process on port', PORT);
    serverProcess = spawn('node', ['server.js'], {
      env: { ...process.env, PORT: PORT, DB_TYPE: 'sqlite', DB_FILE: './test_database.sqlite' },
      stdio: 'inherit'
    });

    // Wait for server to load db and start listening
    await sleep(3000);

    let testUserToken = null;
    let testUserId = null;

    // Test 1: Sign up new user
    console.log('\n[Test 1] Registering new user (test_dev@saasify.com)...');
    const regRes = await makeRequest('POST', '/api/auth/register', {
      name: 'Developer Test',
      email: 'test_dev@saasify.com',
      password: 'testPassword123'
    });
    console.log('Response Status:', regRes.status);
    console.log('Body:', regRes.body);
    if (regRes.status !== 201) throw new Error('Registration failed');
    testUserToken = regRes.body.token;
    testUserId = regRes.body.user.id;

    // Test 2: Try to access gated SEO Content Analyzer (Requires Pro/Premium)
    console.log('\n[Test 2] Accessing gated SEO analyzer on FREE plan (Should fail with 403)...');
    const seoRes1 = await makeRequest('POST', '/api/saas/seo-analyze', {
      content: 'Optimize keywords for saas subscription platform'
    }, testUserToken);
    console.log('Response Status:', seoRes1.status);
    console.log('Error Message:', seoRes1.body.error);
    if (seoRes1.status !== 403) throw new Error('Free user was incorrectly allowed to query Pro utility');

    // Test 3: Daily Quota limit enforcement (Free limit = 5 calls)
    console.log('\n[Test 3] Testing Free daily quota limits (making 6 sandbox calls)...');
    for (let i = 1; i <= 6; i++) {
      const pingRes = await makeRequest('POST', '/api/saas/sandbox-ping', { input: `Ping number ${i}` }, testUserToken);
      console.log(`Call ${i} status:`, pingRes.status, 'Quota used:', pingRes.body.quotaUsed || pingRes.body.error);
      
      if (i <= 5 && pingRes.status !== 200) {
        throw new Error(`Call ${i} failed prematurely`);
      }
      if (i === 6 && pingRes.status !== 429) {
        throw new Error('Limit gate failed to trigger 429 status code on 6th request');
      }
    }

    // Test 4: Subscription Upgrade order creation
    console.log('\n[Test 4] Initiating upgrade to Pro plan...');
    const orderRes = await makeRequest('POST', '/api/payments/order', { planName: 'pro' }, testUserToken);
    console.log('Response Status:', orderRes.status);
    console.log('Order Details:', orderRes.body);
    if (orderRes.status !== 200 || !orderRes.body.isMock) throw new Error('Failed to create mock sandbox payment order');
    const orderId = orderRes.body.orderId;

    // Test 5: Verify payment signature (upgrades database record)
    console.log('\n[Test 5] Verifying payment order signature (Should upgrade user to Pro)...');
    const verifyRes = await makeRequest('POST', '/api/payments/verify', {
      razorpay_order_id: orderId,
      razorpay_payment_id: 'pay_test_payment_id_123',
      razorpay_signature: 'test_sig',
      isMock: true
    }, testUserToken);
    console.log('Response Status:', verifyRes.status);
    console.log('Upgrade Results:', verifyRes.body);
    if (verifyRes.status !== 200) throw new Error('Payment verification failed');

    // Test 6: Verify upgraded user can access Pro tool
    console.log('\n[Test 6] Re-testing SEO Analyzer with upgraded Pro subscription (Should succeed)...');
    const seoRes2 = await makeRequest('POST', '/api/saas/seo-analyze', {
      content: 'Optimize keywords for saas subscription platform'
    }, testUserToken);
    console.log('Response Status:', seoRes2.status);
    console.log('SEO Report Score:', seoRes2.body.seoScore, 'suggestions:', seoRes2.body.suggestions.length);
    if (seoRes2.status !== 200) throw new Error('Upgraded user was blocked on SEO analyzer');

    // Test 7: Log in as Platform Administrator
    console.log('\n[Test 7] Logging in as Admin (admin@saasify.com)...');
    const adminLoginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@saasify.com',
      password: 'admin123'
    });
    console.log('Response Status:', adminLoginRes.status);
    if (adminLoginRes.status !== 200) throw new Error('Admin login failed');
    const adminToken = adminLoginRes.body.token;

    // Test 8: Fetch administrative metric reports
    console.log('\n[Test 8] Fetching platform metrics from Admin console...');
    const metricsRes = await makeRequest('GET', '/api/admin/metrics', null, adminToken);
    console.log('Response Status:', metricsRes.status);
    console.log('System Metrics:', metricsRes.body.metrics);
    if (metricsRes.status !== 200) throw new Error('Admin metrics fetching failed');

    console.log('\n==================================================');
    console.log(' ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ✅');
    console.log('==================================================\n');
    cleanup(serverProcess, 0);

  } catch (error) {
    console.error('\n==================================================');
    console.error(' INTEGRATION TESTING ENCOUNTERED A FAILURE ❌');
    console.error(' Reason:', error.message);
    console.error('==================================================\n');
    cleanup(serverProcess, 1);
  }
}

function cleanup(proc, exitCode) {
  if (proc) {
    console.log('[Test] Shutting down backend listener...');
    proc.kill('SIGINT');
  }
  setTimeout(() => process.exit(exitCode), 1000);
}

runTests();
