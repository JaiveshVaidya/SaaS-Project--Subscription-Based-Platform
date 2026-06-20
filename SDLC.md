# Software Development Life Cycle (SDLC) - SaaSify Platform

This document describes the Software Development Life Cycle (SDLC) framework utilized in planning, designing, building, and verifying the **SaaSify Subscription-Based Platform**.

---

## 1. Requirement Analysis & Planning

### Functional Requirements
*   **User Management:** Register, login, and authenticate users using cryptographically secure passwords (bcryptjs) and stateless JSON Web Tokens (JWT).
*   **Subscription Matrix:** A three-tiered membership hierarchy:
    *   `Free`: Gated access to basic sandbox API ping; daily quota cap of 5 calls.
    *   `Pro`: Access to the SEO keyword content analyzer; daily quota cap of 50 calls.
    *   `Premium`: Full access to the SEO content analyzer, AI document classifier, and developer API key generator; daily quota cap of 500 calls.
*   **Billing & Payments:** Seamless integration with Razorpay (supporting actual transaction checkouts and a sandboxed payment simulator when credentials are empty).
*   **Admin Dashboard:** Platform monitoring suite displaying overall platform signups, active tier ratios, total revenue, transaction audit logs, and account options (subscription manual override or deletion).
*   **Daily Quota Resets:** Automatically resetting API request metrics at UTC midnight.

### Non-Functional Requirements
*   **Security:** Hash stored passwords, sign and verify JWT keys, sanitize user text inputs, and verify payment payloads using HMAC-SHA256 signatures.
*   **Availability & Database Fallback:** Ensure zero-setup database migrations by dynamically falling back from MySQL pool clusters to local SQLite databases if default environment keys are missing.
*   **Performance:** Enable connection pooling to database servers.

---

## 2. System Architecture & Design

### Relational Database Schema Design
We design a clean, normalized relational model:

```mermaid
erDiagram
    users {
        int id PK
        string name
        string email UK
        string password
        string role
        timestamp created_at
    }
    subscriptions {
        int id PK
        int user_id FK
        string plan_name
        string status
        string razorpay_order_id
        string razorpay_payment_id
        timestamp current_period_end
        timestamp created_at
    }
    api_usages {
        int id PK
        int user_id FK
        int request_count
        date last_reset_date
    }
    transactions {
        int id PK
        int user_id FK
        string order_id
        string payment_id
        string signature
        int amount
        string plan_name
        string status
        timestamp created_at
    }
    users ||--|| subscriptions : has
    users ||--|| api_usages : tracks
    users ||--o{ transactions : logs
```

### Razorpay Integration Flow
To guarantee security, the client does not directly manipulate subscription states. Instead, a strict double-handshake payment state is implemented:

```mermaid
sequenceDiagram
    participant User as React Frontend
    participant App as Express Backend
    participant Rzp as Razorpay Server
    
    User->>App: Request Order Creation (Plan: Pro/Premium)
    App->>Rzp: Initialize Order (Amount, Currency)
    Rzp-->>App: Return Order Details (ID, Receipt)
    App->>App: Log Pending Transaction in DB
    App-->>User: Return Order Details
    User->>User: Launch Razorpay Overlay (Payment input)
    User->>Rzp: Submit payment
    Rzp-->>User: Return Payment Signature, Payment ID
    User->>App: Submit Verification Request (Order ID, Payment ID, Signature)
    App->>App: Compute SHA256 HMAC of Order+Payment ID
    alt Signature Matches
        App->>App: Mark Transaction Completed
        App->>App: Upgrade User Subscription (30 Days Validity)
        App-->>User: Subscription Active Success Response
    else Signature Fails
        App->>App: Mark Transaction Failed
        App-->>User: Invalid Payment Signature Error
    end
```

---

## 3. Implementation Stage

The system is split into two isolated layers:
1.  **Backend Services (`/backend`):** REST API built with Node.js and Express.
    *   `config/db.js`: Contains connection pools and database schema migration queries. Runs automatically on startup.
    *   `middleware/auth.js`: Verifies JWT authentication headers and filters routing access by roles.
    *   `routes/authRoutes.js`: Exposes registration, login, and synchronization checks.
    *   `routes/paymentRoutes.js`: Processes Razorpay orders and webhook signature validations.
    *   `routes/saasRoutes.js`: Houses the gated SaaS logic and checks query limits on endpoints.
    *   `routes/adminRoutes.js`: Feeds administrative statistics and table operations.
2.  **Frontend Interface (`/frontend`):** Single-page application built on Vite and React.
    *   Styled entirely with custom CSS in `index.css`. Includes dark mode visual themes.
    *   Includes sandbox mock checkout simulators to enable offline payment evaluation.

---

## 4. Verification & Testing

### Test Suite Execution
*   **Authentication Validation:** Confirm passwords hash correctly and users without JWT tokens are blocked on gated pages.
*   **Plan Gate Enforcement:** Verify that trying to call the SEO Analyzer on a Free tier returns `403 Forbidden` and requesting a Developer API Key on Pro returns the same.
*   **Quota Limits Resets:** Simulated request queries are fired until the quota threshold is crossed. Confirm that the API returns `429 Too Many Requests`. Change the date in the database and verify that request counts reset to `0` on the next query.
*   **Database Migrations:** Running the application against empty databases to verify schemas compile without errors.

---

## 5. Deployment & Maintenance

### Deployment Stack
*   **Host Environment:** Node.js (v18+) host.
*   **Database:** Relational MySQL clusters with configured backups.
*   **Secret Management:** Environment variable managers (.env files) to control API signatures, JWT tokens, and ports.

### Continuous Monitoring
*   Daily cron audits to clean up expired subscription accounts.
*   Logging metrics for API counts to track performance.
