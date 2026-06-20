const jwt = require('jsonwebtoken');
const { db } = require('../config/db');

async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production');
    
    // Fetch user details and join with their subscription status
    const queryStr = `
      SELECT u.id, u.name, u.email, u.role, s.plan_name, s.status as sub_status 
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      WHERE u.id = ?
    `;
    const users = await db.query(queryStr, [decoded.id]);
    
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found.' });
    }

    req.user = users[0];
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid or expired token.' });
  }
}

function isAdmin(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ error: 'Access forbidden. Admin authority required.' });
  }
}

module.exports = {
  authenticateJWT,
  isAdmin
};
