# SaaSify - Subscription-Based Developer Platform

SaaSify is a professional, full-stack subscription platform that provides gated access to a suite of developer utility tools. Built with a modern dark-themed React frontend and a Node.js/Express backend, it enforces strict daily request limits based on a user's subscription tier. Payments are processed securely via Razorpay, complete with an automated offline checkout simulator for quick local testing.

---

## 🚀 Features

*   **User Authentication:** Secure JWT-based registration and login with bcryptjs password hashing.
*   **Subscription Matrix:**
    *   `Free` Tier (₹0): Access to the Sandbox API Ping (Daily Limit: 5 requests).
    *   `Pro` Tier (₹499/mo): Access to SEO Content Analyzer + Sandbox API (Daily Limit: 50 requests).
    *   `Premium` Tier (₹1499/mo): Access to all utilities + AI Document Classifier + Custom Developer API Key Generator (Daily Limit: 500 requests).
*   **Razorpay Payment Integration:** Seamless backend-verified checkout flow. If real credentials are not supplied, the platform falls back to a sandbox payment simulator.
*   **Admin Control Board:** Monitor users, inspect active subscription ratios, audit platform revenue logs, manually override user tiers, or delete accounts.
*   **Dynamic Database Layer:** Out-of-the-box dual support for **MySQL** and a zero-setup auto-migrating **SQLite** development database, configurable via environment variables.

---

## 📁 Repository Structure

```text
├── backend/
│   ├── config/
│   │   └── db.js            # DB connections & table schemas setup
│   ├── middleware/
│   │   └── auth.js          # Authentication & admin filters
│   ├── routes/
│   │   ├── authRoutes.js    # Register, login, profile synchronization
│   │   ├── paymentRoutes.js # Razorpay order & signature checks
│   │   ├── saasRoutes.js    # Gated utility endpoints & limit checking
│   │   └── adminRoutes.js   # Analytics & user management
│   ├── .env                 # Server environment variables
│   ├── package.json         # Backend scripts & configurations
│   └── server.js            # Express server entry point
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminDashboard.jsx # Admin metrics panel
│   │   │   ├── Auth.jsx           # User Login / Signup form
│   │   │   ├── Dashboard.jsx      # User console & utility play areas
│   │   │   ├── Home.jsx           # Landings page
│   │   │   ├── Navbar.jsx         # Sticky navigation headers
│   │   │   └── Pricing.jsx        # Subscriptions cards matrix
│   │   ├── App.jsx                # Layout router and state
│   │   ├── index.css              # Dark CSS Design tokens
│   │   └── main.jsx               # React bootstrapping
│   ├── index.html                 # Main templates HTML
│   └── package.json               # Frontend dependencies
│
├── README.md                # Project documentation
└── SDLC.md                  # Software Development Life Cycle report
```

---

## ⚙️ Prerequisites

Ensure you have the following installed locally:
*   [Node.js](https://nodejs.org/) (v18 or higher)
*   [NPM](https://www.npmjs.com/) (v9 or higher)
*   (Optional) [MySQL Server](https://www.mysql.com/)

---

## 🛠️ Step-by-Step Installation

### Step 1: Clone and Configure the Backend
1. Open a terminal and navigate to the project directory:
   ```bash
   cd backend
   ```
2. Install node dependencies:
   ```bash
   npm install
   ```
3. Initialize the environment configuration. A `.env` file has been pre-configured to use **SQLite** by default for instant local execution. If you prefer to use **MySQL**, edit the `.env` variables:
   ```env
   PORT=5000
   JWT_SECRET=super_secret_jwt_key_change_me_in_production
   JWT_EXPIRES_IN=7d

   DB_TYPE=mysql
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=saas_db
   DB_PORT=3306
   ```

### Step 2: Boot the Backend Server
Start the Express API server:
```bash
npm run dev
```
Upon successful boot, the database schema migrations will execute automatically, creating the required tables and seeding the default administrator account.
*   **Database Admin Seed Account:**
    *   **Email:** `admin@saasify.com`
    *   **Password:** `admin123`

---

### Step 3: Install and Start the Frontend
1. Open a new terminal tab and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install client dependencies:
   ```bash
   npm install
   ```
3. Start the React development server:
   ```bash
   npm run dev
   ```
4. Access the platform by opening [http://localhost:5173](http://localhost:5173) in your browser.

---

## 💳 Testing Payments locally (Sandbox Simulation)

By default, the platform runs in sandbox mode without requiring active Razorpay credentials:
1. Log in to an account (or register a new user).
2. Navigate to **Pricing** in the navigation bar.
3. Click "Upgrade to Pro" or "Upgrade to Premium".
4. A customized **Razorpay Payment Sandbox Simulator Modal** will appear.
5. Click **"Authorize Simulated Payment"**. The backend will process a simulated signature, update your account plan, and log the transaction.
6. Verify your updated plan status on the **Console Console** dashboard!

To integrate your actual Razorpay testing account, simply register at [Razorpay Developer Sandbox](https://razorpay.com/) and replace the `.env` fields in the backend:
```env
RAZORPAY_KEY_ID=rzp_test_YourKeyId
RAZORPAY_KEY_SECRET=YourKeySecret
```

---

## 📡 API Reference Endpoint Table

### Authentication API
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Sign up a new user, defaults to `free` plan. | None |
| `POST` | `/api/auth/login` | Log in and receive a JWT token. | None |
| `GET` | `/api/auth/profile` | Sync current user subscription plan and API quotas. | JWT Token |

### Payments API
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/payments/config` | Fetches Razorpay Key ID and Sandbox status. | JWT Token |
| `POST` | `/api/payments/order` | Creates a new payment order (Pro/Premium). | JWT Token |
| `POST` | `/api/payments/verify` | Validates signatures and updates user tiers. | JWT Token |

### SaaS Gated Utilities
| Method | Endpoint | Description | Active Tier Gated |
|---|---|---|---|
| `POST` | `/api/saas/sandbox-ping` | Ping input processing (Quota limits: 5/day). | Free / Pro / Premium |
| `POST` | `/api/saas/seo-analyze` | Keyword parsing engine (Quota limits: 50/day). | Pro / Premium |
| `POST` | `/api/saas/metadata-extract` | Document MIME scanner (Quota limits: 500/day). | Premium |
| `POST` | `/api/saas/api-key` | Generate client token secrets. | Premium |

### Admin Dashboard API
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/admin/metrics` | Returns total platform counts, revenue, and active subscriptions. | JWT Token + Admin Role |
| `GET` | `/api/admin/users` | List all accounts, active plans, and request counts. | JWT Token + Admin Role |
| `PUT` | `/api/admin/users/:id/subscription` | Force manually override user plan. | JWT Token + Admin Role |
| `DELETE` | `/api/admin/users/:id` | Permanently deletes a user profile. | JWT Token + Admin Role |
