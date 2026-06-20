const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { db } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');

// Get Razorpay client configuration (useful for frontend to know which Key ID to use)
router.get('/config', authenticateJWT, (req, res) => {
  res.json({
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockKeyId123',
    isMock: !process.env.RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID.startsWith('rzp_test_mock')
  });
});

// Create payment order
router.post('/order', authenticateJWT, async (req, res) => {
  const { planName } = req.body;
  const userId = req.user.id;

  if (!planName || !['pro', 'premium'].includes(planName.toLowerCase())) {
    return res.status(400).json({ error: 'Invalid plan selection. Supported plans: pro, premium' });
  }

  // Define pricing in INR (amount is represented in paise: 1 INR = 100 paise)
  const prices = {
    pro: 499, // ₹499
    premium: 1499 // ₹1499
  };

  const amountInPaise = prices[planName.toLowerCase()] * 100;
  const currency = 'INR';
  const receipt = `rcpt_${userId}_${Date.now()}`;

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const isMockEnv = !keyId || keyId.startsWith('rzp_test_mock') || !keySecret;

  try {
    if (isMockEnv) {
      // Mock order generation for testing without real credentials
      const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
      
      // Save pending transaction
      await db.run(
        'INSERT INTO transactions (user_id, order_id, amount, plan_name, status) VALUES (?, ?, ?, ?, ?)',
        [userId, mockOrderId, prices[planName.toLowerCase()], planName.toLowerCase(), 'pending']
      );

      return res.json({
        isMock: true,
        orderId: mockOrderId,
        amount: amountInPaise,
        currency,
        receipt
      });
    }

    // Real Razorpay integration
    const rzp = new Razorpay({
      key_id: keyId,
      key_secret: keySecret
    });

    const order = await rzp.orders.create({
      amount: amountInPaise,
      currency,
      receipt
    });

    // Save pending transaction in database
    await db.run(
      'INSERT INTO transactions (user_id, order_id, amount, plan_name, status) VALUES (?, ?, ?, ?, ?)',
      [userId, order.id, prices[planName.toLowerCase()], planName.toLowerCase(), 'pending']
    );

    return res.json({
      isMock: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt
    });

  } catch (error) {
    console.error('Razorpay order creation error:', error);
    return res.status(500).json({ error: 'Failed to create payment order. Using mock sandbox might be required.' });
  }
});

// Verify payment signature
router.post('/verify', authenticateJWT, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, isMock } = req.body;
  const userId = req.user.id;

  if (!razorpay_order_id) {
    return res.status(400).json({ error: 'Missing required validation fields.' });
  }

  try {
    // Retrieve pending transaction
    const transactions = await db.query(
      'SELECT * FROM transactions WHERE order_id = ? AND user_id = ? AND status = ?',
      [razorpay_order_id, userId, 'pending']
    );

    if (transactions.length === 0) {
      return res.status(400).json({ error: 'Invalid order reference or transaction is already processed.' });
    }

    const transaction = transactions[0];
    const targetPlan = transaction.plan_name;

    if (isMock) {
      // Mock payment verification (always passes for sandbox testing)
      const paymentId = razorpay_payment_id || `pay_mock_${crypto.randomBytes(8).toString('hex')}`;
      
      // Update transaction status
      await db.run(
        'UPDATE transactions SET payment_id = ?, signature = ?, status = ? WHERE id = ?',
        [paymentId, 'mock_signature', 'completed', transaction.id]
      );

      // Upgrade subscription details (set period end to 30 days from now)
      const periodEnd = new Date();
      periodEnd.setDate(periodEnd.getDate() + 30);
      const periodEndStr = periodEnd.toISOString().slice(0, 19).replace('T', ' ');

      // Upsert subscription
      const existingSub = await db.query('SELECT id FROM subscriptions WHERE user_id = ?', [userId]);
      if (existingSub.length > 0) {
        await db.run(
          'UPDATE subscriptions SET plan_name = ?, status = ?, razorpay_order_id = ?, razorpay_payment_id = ?, current_period_end = ? WHERE user_id = ?',
          [targetPlan, 'active', razorpay_order_id, paymentId, periodEndStr, userId]
        );
      } else {
        await db.run(
          'INSERT INTO subscriptions (user_id, plan_name, status, razorpay_order_id, razorpay_payment_id, current_period_end) VALUES (?, ?, ?, ?, ?, ?)',
          [userId, targetPlan, 'active', razorpay_order_id, paymentId, periodEndStr]
        );
      }

      return res.json({
        message: 'Mock payment verified and subscription upgraded successfully!',
        plan: targetPlan
      });
    }

    // Real Signature Verification
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    const bodyStr = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(bodyStr.toString())
      .digest('hex');

    const isSignatureValid = expectedSignature === razorpay_signature;

    if (!isSignatureValid) {
      await db.run('UPDATE transactions SET status = ? WHERE id = ?', ['failed', transaction.id]);
      return res.status(400).json({ error: 'Payment signature validation failed.' });
    }

    // Successful real payment
    await db.run(
      'UPDATE transactions SET payment_id = ?, signature = ?, status = ? WHERE id = ?',
      [razorpay_payment_id, razorpay_signature, 'completed', transaction.id]
    );

    const periodEnd = new Date();
    periodEnd.setDate(periodEnd.getDate() + 30);
    const periodEndStr = periodEnd.toISOString().slice(0, 19).replace('T', ' ');

    // Add or update subscription (database independent)
    const existingSubReal = await db.query('SELECT id FROM subscriptions WHERE user_id = ?', [userId]);
    if (existingSubReal.length > 0) {
      await db.run(
        'UPDATE subscriptions SET plan_name = ?, status = ?, razorpay_order_id = ?, razorpay_payment_id = ?, current_period_end = ? WHERE user_id = ?',
        [targetPlan, 'active', razorpay_order_id, razorpay_payment_id, periodEndStr, userId]
      );
    } else {
      await db.run(
        'INSERT INTO subscriptions (user_id, plan_name, status, razorpay_order_id, razorpay_payment_id, current_period_end) VALUES (?, ?, ?, ?, ?, ?)',
        [userId, targetPlan, 'active', razorpay_order_id, razorpay_payment_id, periodEndStr]
      );
    }

    return res.json({
      message: 'Payment verified and subscription activated successfully!',
      plan: targetPlan
    });

  } catch (error) {
    console.error('Payment verification error:', error);
    return res.status(500).json({ error: 'Failed to verify payment.' });
  }
});

module.exports = router;
