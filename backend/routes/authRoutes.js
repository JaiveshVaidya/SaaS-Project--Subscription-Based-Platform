const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/db');
const { authenticateJWT } = require('../middleware/auth');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Register a new user
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Please provide all required fields (name, email, password).' });
  }

  try {
    // Check if user already exists
    const existingUsers = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'A user with this email already exists.' });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const userResult = await db.run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, 'user']
    );
    const userId = userResult.id;

    // Create a default FREE subscription
    await db.run(
      'INSERT INTO subscriptions (user_id, plan_name, status) VALUES (?, ?, ?)',
      [userId, 'free', 'active']
    );

    // Initialize API usage tracker with today's date
    const todayStr = new Date().toISOString().split('T')[0];
    await db.run(
      'INSERT INTO api_usages (user_id, request_count, last_reset_date) VALUES (?, ?, ?)',
      [userId, 0, todayStr]
    );

    // Generate JWT
    const token = jwt.sign({ id: userId, email, role: 'user' }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    return res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: {
        id: userId,
        name,
        email,
        role: 'user',
        plan_name: 'free',
        sub_status: 'active'
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
});

// Login user
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Please provide email and password.' });
  }

  try {
    // Fetch user and join with subscription
    const queryStr = `
      SELECT u.id, u.name, u.email, u.password, u.role, s.plan_name, s.status as sub_status 
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      WHERE u.email = ?
    `;
    const users = await db.query(queryStr, [email]);
    if (users.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    const user = users[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password.' });
    }

    // Generate JWT
    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    return res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        plan_name: user.plan_name || 'free',
        sub_status: user.sub_status || 'active'
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
});

// Get user profile (includes subscription status and current api usage details)
router.get('/profile', authenticateJWT, async (req, res) => {
  try {
    const userId = req.user.id;
    const todayStr = new Date().toISOString().split('T')[0];

    // Get current API usage
    let usage = await db.query('SELECT * FROM api_usages WHERE user_id = ?', [userId]);

    if (usage.length === 0) {
      // Create if missing
      await db.run('INSERT INTO api_usages (user_id, request_count, last_reset_date) VALUES (?, ?, ?)', [userId, 0, todayStr]);
      usage = [{ user_id: userId, request_count: 0, last_reset_date: todayStr }];
    } else {
      // Quota limit reset check: if last_reset_date is in the past, reset count to 0
      const userUsage = usage[0];
      if (userUsage.last_reset_date !== todayStr) {
        await db.run('UPDATE api_usages SET request_count = 0, last_reset_date = ? WHERE user_id = ?', [todayStr, userId]);
        userUsage.request_count = 0;
        userUsage.last_reset_date = todayStr;
      }
    }

    // Get current transaction log
    const transactions = await db.query(
      'SELECT id, order_id, payment_id, amount, plan_name, status, created_at FROM transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 5',
      [userId]
    );

    return res.json({
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        plan_name: req.user.plan_name || 'free',
        sub_status: req.user.sub_status || 'active'
      },
      apiUsage: {
        request_count: usage[0].request_count,
        last_reset_date: usage[0].last_reset_date
      },
      recentTransactions: transactions
    });

  } catch (error) {
    console.error('Profile fetch error:', error);
    return res.status(500).json({ error: 'Internal server error while retrieving profile details.' });
  }
});

module.exports = router;
