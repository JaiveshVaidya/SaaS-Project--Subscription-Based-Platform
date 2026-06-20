const express = require('express');
const router = express.Router();
const { db } = require('../config/db');
const { authenticateJWT, isAdmin } = require('../middleware/auth');

// Get overall platform metrics
router.get('/metrics', authenticateJWT, isAdmin, async (req, res) => {
  try {
    // 1. Total User Count
    const totalUsersQuery = await db.query('SELECT COUNT(*) as count FROM users');
    const totalUsers = totalUsersQuery[0].count;

    // 2. Subscription Breakdown
    const planBreakdownQuery = await db.query(`
      SELECT plan_name, COUNT(*) as count 
      FROM subscriptions 
      WHERE status = 'active'
      GROUP BY plan_name
    `);
    
    const plans = { free: 0, pro: 0, premium: 0 };
    planBreakdownQuery.forEach(row => {
      const p = (row.plan_name || 'free').toLowerCase();
      if (plans.hasOwnProperty(p)) {
        plans[p] = row.count;
      }
    });

    // 3. Total Platform Revenue
    const revenueQuery = await db.query("SELECT SUM(amount) as total FROM transactions WHERE status = 'completed'");
    const totalRevenue = revenueQuery[0].total || 0;

    // 4. Recent Transactions
    const recentTransactions = await db.query(`
      SELECT t.id, u.name as user_name, u.email as user_email, t.amount, t.plan_name, t.status, t.created_at
      FROM transactions t
      JOIN users u ON t.user_id = u.id
      ORDER BY t.created_at DESC
      LIMIT 10
    `);

    res.json({
      metrics: {
        totalUsers,
        activeSubscriptions: plans,
        totalRevenue
      },
      recentTransactions
    });

  } catch (error) {
    console.error('Admin metrics error:', error);
    res.status(500).json({ error: 'Failed to fetch platform metrics.' });
  }
});

// Get detailed list of all users
router.get('/users', authenticateJWT, isAdmin, async (req, res) => {
  try {
    const usersQuery = `
      SELECT u.id, u.name, u.email, u.role, u.created_at, 
             s.plan_name, s.status as sub_status, s.current_period_end,
             a.request_count as api_requests
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      LEFT JOIN api_usages a ON u.id = a.user_id
      ORDER BY u.created_at DESC
    `;
    const users = await db.query(usersQuery);
    res.json(users);
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch platform users.' });
  }
});

// Override subscription tier for a specific user
router.put('/users/:id/subscription', authenticateJWT, isAdmin, async (req, res) => {
  const targetUserId = req.params.id;
  const { planName } = req.body;

  if (!planName || !['free', 'pro', 'premium'].includes(planName.toLowerCase())) {
    return res.status(400).json({ error: 'Invalid plan selection.' });
  }

  try {
    // Check if target user exists
    const users = await db.query('SELECT id FROM users WHERE id = ?', [targetUserId]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'Target user not found.' });
    }

    const targetPlan = planName.toLowerCase();
    const periodEnd = new Date();
    periodEnd.setDate(periodEnd.getDate() + 30);
    const periodEndStr = periodEnd.toISOString().slice(0, 19).replace('T', ' ');

    // Upsert subscription logic
    const existingSub = await db.query('SELECT id FROM subscriptions WHERE user_id = ?', [targetUserId]);
    if (existingSub.length > 0) {
      await db.run(
        'UPDATE subscriptions SET plan_name = ?, status = ?, razorpay_order_id = ?, razorpay_payment_id = ?, current_period_end = ? WHERE user_id = ?',
        [targetPlan, 'active', 'admin_override', 'admin_override', periodEndStr, targetUserId]
      );
    } else {
      await db.run(
        'INSERT INTO subscriptions (user_id, plan_name, status, razorpay_order_id, razorpay_payment_id, current_period_end) VALUES (?, ?, ?, ?, ?, ?)',
        [targetUserId, targetPlan, 'active', 'admin_override', 'admin_override', periodEndStr]
      );
    }

    // Insert dummy completed transaction for audit
    await db.run(
      'INSERT INTO transactions (user_id, order_id, payment_id, signature, amount, plan_name, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [targetUserId, 'admin_override', 'admin_override', 'admin_override', 0, targetPlan, 'completed']
    );

    res.json({ message: `Successfully updated user subscription to ${targetPlan.toUpperCase()}.` });

  } catch (error) {
    console.error('Subscription override error:', error);
    res.status(500).json({ error: 'Failed to override user subscription.' });
  }
});

// Delete user account
router.delete('/users/:id', authenticateJWT, isAdmin, async (req, res) => {
  const targetUserId = req.params.id;

  if (parseInt(targetUserId) === req.user.id) {
    return res.status(400).json({ error: 'Admins cannot delete their own active accounts.' });
  }

  try {
    const result = await db.run('DELETE FROM users WHERE id = ?', [targetUserId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ message: 'User account and associated data deleted successfully.' });
  } catch (error) {
    console.error('User delete error:', error);
    res.status(500).json({ error: 'Failed to delete user.' });
  }
});

module.exports = router;
