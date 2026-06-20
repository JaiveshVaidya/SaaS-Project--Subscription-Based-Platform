const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config();

let dbType = process.env.DB_TYPE || 'sqlite';
let pool = null;
let sqliteDb = null;

// Unified database query interface
const db = {
  async query(sql, params = []) {
    if (dbType === 'mysql') {
      const [rows] = await pool.query(sql, params);
      return rows;
    } else {
      return new Promise((resolve, reject) => {
        // SQLite uses all as query
        sqliteDb.all(sql, params, (err, rows) => {
          if (err) reject(err);
          else resolve(rows);
        });
      });
    }
  },

  async run(sql, params = []) {
    if (dbType === 'mysql') {
      const [result] = await pool.execute(sql, params);
      return { id: result.insertId, affectedRows: result.affectedRows };
    } else {
      return new Promise((resolve, reject) => {
        sqliteDb.run(sql, params, function (err) {
          if (err) reject(err);
          else resolve({ id: this.lastID, affectedRows: this.changes });
        });
      });
    }
  }
};

async function initializeDatabase() {
  console.log(`[Database] Initializing ${dbType.toUpperCase()} database...`);

  if (dbType === 'mysql') {
    const mysql = require('mysql2/promise');
    
    // First connection to ensure DB exists
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      port: process.env.DB_PORT || 3306
    });

    const dbName = process.env.DB_NAME || 'saas_db';
    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await connection.end();

    // Now create pool with DB specified
    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: dbName,
      port: process.env.DB_PORT || 3306,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    
    console.log('[Database] MySQL pool connected.');
  } else {
    // SQLite3 fallback
    const sqlite3 = require('sqlite3').verbose();
    const dbFile = path.resolve(__dirname, '..', process.env.DB_FILE || 'saas_database.sqlite');
    
    sqliteDb = new sqlite3.Database(dbFile, (err) => {
      if (err) {
        console.error('[Database] SQLite connection error:', err.message);
      } else {
        console.log(`[Database] SQLite connected to file: ${dbFile}`);
      }
    });
  }

  // Create tables if they do not exist
  await createTables();
  await seedAdminUser();
}

async function createTables() {
  const isMySQL = dbType === 'mysql';
  
  // Table creation syntax is slightly different for autoincrement & foreign keys, but we can write standard queries
  const createUsersTable = isMySQL 
    ? `CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )`
    : `CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`;

  const createSubscriptionsTable = isMySQL
    ? `CREATE TABLE IF NOT EXISTS subscriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE NOT NULL,
        plan_name VARCHAR(50) DEFAULT 'free',
        status VARCHAR(50) DEFAULT 'active',
        razorpay_order_id VARCHAR(255),
        razorpay_payment_id VARCHAR(255),
        current_period_end TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`
    : `CREATE TABLE IF NOT EXISTS subscriptions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE NOT NULL,
        plan_name TEXT DEFAULT 'free',
        status TEXT DEFAULT 'active',
        razorpay_order_id TEXT,
        razorpay_payment_id TEXT,
        current_period_end DATETIME NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`;

  const createApiUsagesTable = isMySQL
    ? `CREATE TABLE IF NOT EXISTS api_usages (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNIQUE NOT NULL,
        request_count INT DEFAULT 0,
        last_reset_date DATE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`
    : `CREATE TABLE IF NOT EXISTS api_usages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE NOT NULL,
        request_count INTEGER DEFAULT 0,
        last_reset_date DATE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`;

  const createTransactionsTable = isMySQL
    ? `CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        order_id VARCHAR(255) NOT NULL,
        payment_id VARCHAR(255),
        signature VARCHAR(255),
        amount INT NOT NULL,
        plan_name VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`
    : `CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        order_id TEXT NOT NULL,
        payment_id TEXT,
        signature TEXT,
        amount INTEGER NOT NULL,
        plan_name TEXT NOT NULL,
        status TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )`;

  try {
    await db.run(createUsersTable);
    await db.run(createSubscriptionsTable);
    await db.run(createApiUsagesTable);
    await db.run(createTransactionsTable);
    console.log('[Database] Schema migrations completed.');
  } catch (error) {
    console.error('[Database] Migration failed:', error);
    throw error;
  }
}

async function seedAdminUser() {
  try {
    const adminEmail = 'admin@saasify.com';
    const users = await db.query('SELECT * FROM users WHERE email = ?', [adminEmail]);
    
    if (users.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const res = await db.run(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        ['SaaSify Admin', adminEmail, hashedPassword, 'admin']
      );
      
      const adminId = res.id;
      // Seed sub for admin as Premium
      await db.run(
        'INSERT INTO subscriptions (user_id, plan_name, status) VALUES (?, ?, ?)',
        [adminId, 'premium', 'active']
      );

      // Seed api_usages
      await db.run(
        'INSERT INTO api_usages (user_id, request_count, last_reset_date) VALUES (?, ?, ?)',
        [adminId, 0, new Date().toISOString().split('T')[0]]
      );
      
      console.log('[Database] Default admin user seeded successfully (admin@saasify.com / admin123).');
    }
  } catch (error) {
    console.error('[Database] Seeding admin failed:', error);
  }
}

module.exports = {
  db,
  initializeDatabase
};
