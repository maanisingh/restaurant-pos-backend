# System Architecture Diagram

## Complete Restaurant POS System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND                                 │
│  https://restaurant.alexandratechlab.com                        │
│                                                                   │
│  React 19.1 + Vite 7.1.3                                        │
│  - TapoSmartPlugService.js (14KB)                               │
│  - PrinterService.js (20KB)                                     │
│  - SessionTracker.jsx (Payment Flow)                            │
│  - SweetAlert2 Dialogs                                          │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ HTTPS/JSON
                         │ Authorization: Bearer JWT
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                    EXPRESS.JS BACKEND                            │
│                   (This Project - NEW!)                          │
│                                                                   │
│  Port: 6100 (Railway assigns dynamically)                       │
│  Node.js 18+ | Express 4.18.2                                   │
│                                                                   │
│  ┌───────────────────────────────────────────────────┐         │
│  │              MIDDLEWARE LAYER                      │         │
│  ├───────────────────────────────────────────────────┤         │
│  │  - Helmet (Security Headers)                      │         │
│  │  - CORS (Cross-Origin Resource Sharing)           │         │
│  │  - Morgan (HTTP Logging)                          │         │
│  │  - JWT Authentication (src/middleware/auth.js)    │         │
│  │  - Error Handler (src/middleware/errorHandler.js) │         │
│  │  - Validation (express-validator)                 │         │
│  └───────────────────────────────────────────────────┘         │
│                                                                   │
│  ┌───────────────────────────────────────────────────┐         │
│  │                   API ROUTES                       │         │
│  ├───────────────────────────────────────────────────┤         │
│  │  /api/auth      → authController.js               │         │
│  │  /api/tables    → tableController.js              │         │
│  │  /api/sessions  → sessionController.js            │         │
│  │  /api/payments  → paymentController.js            │         │
│  │  /api/devices   → deviceController.js             │         │
│  │  /api/printers  → printerController.js            │         │
│  │  /api/admin     → adminController.js              │         │
│  └───────────────────────────────────────────────────┘         │
│                                                                   │
│  ┌───────────────────────────────────────────────────┐         │
│  │              BUSINESS LOGIC                        │         │
│  ├───────────────────────────────────────────────────┤         │
│  │  Controllers:                                      │         │
│  │  - Authentication (register, login, JWT)          │         │
│  │  - Table Management (CRUD, status, assignment)    │         │
│  │  - Session Tracking (start, end, billing)         │         │
│  │  - Payment Processing (cash, card, UPI, wallet)   │         │
│  │  - Device Control (on/off, brightness, energy)    │         │
│  │  - Printer Management (config, test, print)       │         │
│  │  - Admin Analytics (stats, revenue, usage)        │         │
│  └───────────────────────────────────────────────────┘         │
│                                                                   │
│  ┌───────────────────────────────────────────────────┐         │
│  │                 UTILITIES                          │         │
│  ├───────────────────────────────────────────────────┤         │
│  │  - JWT Generation & Verification                  │         │
│  │  - Password Hashing (bcrypt)                      │         │
│  │  - Receipt Generation (text & HTML)               │         │
│  └───────────────────────────────────────────────────┘         │
│                                                                   │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         │ PostgreSQL Protocol
                         │ Parameterized Queries
                         │ Connection Pool (max: 20)
                         │
┌────────────────────────▼────────────────────────────────────────┐
│                  POSTGRESQL DATABASE                             │
│                    (Railway Plugin)                              │
│                                                                   │
│  ┌─────────────────────────────────────────────────┐           │
│  │  users                                           │           │
│  │  ├── id, username, email, password_hash         │           │
│  │  ├── role (admin/staff/user)                    │           │
│  │  └── is_active, last_login, created_at          │           │
│  └─────────────────────────────────────────────────┘           │
│                                                                   │
│  ┌─────────────────────────────────────────────────┐           │
│  │  restaurant_tables                               │           │
│  │  ├── id, table_number, capacity                 │           │
│  │  ├── status, smart_device_id                    │           │
│  │  └── location, description                      │           │
│  └─────────────────────────────────────────────────┘           │
│                                                                   │
│  ┌─────────────────────────────────────────────────┐           │
│  │  smart_devices                                   │           │
│  │  ├── id, device_name, device_type               │           │
│  │  ├── device_model, ip_address, mac_address      │           │
│  │  ├── status, current_state, brightness          │           │
│  │  └── energy_monitoring                          │           │
│  └─────────────────────────────────────────────────┘           │
│                                                                   │
│  ┌─────────────────────────────────────────────────┐           │
│  │  sessions                                        │           │
│  │  ├── id, table_id, user_id                      │           │
│  │  ├── start_time, end_time, duration             │           │
│  │  ├── hourly_rate, amount_charged                │           │
│  │  └── status, notes                              │           │
│  └─────────────────────────────────────────────────┘           │
│                                                                   │
│  ┌─────────────────────────────────────────────────┐           │
│  │  payments                                        │           │
│  │  ├── id, session_id, amount                     │           │
│  │  ├── payment_method, payment_status             │           │
│  │  ├── transaction_id, receipt_number             │           │
│  │  └── payment_date                               │           │
│  └─────────────────────────────────────────────────┘           │
│                                                                   │
│  ┌─────────────────────────────────────────────────┐           │
│  │  printer_configs                                 │           │
│  │  ├── id, printer_name, printer_type             │           │
│  │  ├── ip_address, port                           │           │
│  │  ├── status, is_default                         │           │
│  │  └── paper_width, encoding                      │           │
│  └─────────────────────────────────────────────────┘           │
│                                                                   │
│  Features:                                                       │
│  - Indexes on frequently queried columns                        │
│  - Foreign key constraints                                      │
│  - Check constraints (amounts >= 0, dates valid)                │
│  - Automatic timestamp triggers (updated_at)                    │
│  - Cascading deletes where appropriate                          │
└──────────────────────────────────────────────────────────────────┘


═══════════════════════════════════════════════════════════════════
                         DATA FLOW
═══════════════════════════════════════════════════════════════════

TYPICAL SESSION FLOW:
────────────────────────────────────────────────────────────────────

1. USER AUTHENTICATION
   Frontend → POST /api/auth/login
            → authController.verifyPassword()
            → generateJWT()
            ← { token: "eyJ..." }

2. START SESSION
   Frontend → POST /api/sessions { table_id: 1 }
            → authenticate() middleware
            → sessionController.createSession()
            → UPDATE restaurant_tables SET status='occupied'
            → INSERT INTO sessions
            ← { session_id: 123, start_time: "..." }

3. CONTROL DEVICE
   Frontend → POST /api/devices/1/control { action: "on" }
            → deviceController.controlDevice()
            → UPDATE smart_devices SET current_state=true
            ← { device: {...}, status: "on" }

4. END SESSION
   Frontend → PUT /api/sessions/123/end
            → sessionController.endSession()
            → Calculate duration & amount
            → UPDATE sessions SET end_time, duration, amount
            → UPDATE restaurant_tables SET status='available'
            ← { session: {...}, amount: 100.00 }

5. PROCESS PAYMENT
   Frontend → POST /api/payments { session_id: 123, ... }
            → paymentController.createPayment()
            → Generate receipt number
            → INSERT INTO payments
            → UPDATE sessions SET status='paid'
            ← { payment_id: 456, receipt_number: "RCP-2025-001" }

6. PRINT RECEIPT
   Frontend → POST /api/printers/print-receipt
            → printerController.printReceipt()
            → Get payment details from DB
            → receiptGenerator.formatReceipt()
            → Send to printer (or return formatted text)
            ← { receipt_content: "...", printed: true }


═══════════════════════════════════════════════════════════════════
                      SECURITY LAYERS
═══════════════════════════════════════════════════════════════════

Layer 1: Transport Security
  - HTTPS (Railway provides SSL certificates)
  - Helmet security headers

Layer 2: Authentication
  - JWT tokens (expires in 7 days)
  - Bearer token in Authorization header
  - Password hashing with bcrypt (10 rounds)

Layer 3: Authorization
  - Role-based access control (admin/staff/user)
  - Route-level authorization middleware
  - Resource ownership validation

Layer 4: Input Validation
  - express-validator on all endpoints
  - Type checking
  - Range validation
  - Format validation (email, IP, MAC address)

Layer 5: Database Security
  - Parameterized queries (SQL injection prevention)
  - Foreign key constraints
  - Check constraints
  - Connection pooling with limits

Layer 6: Error Handling
  - Sanitized error messages (no stack traces in production)
  - Proper HTTP status codes
  - Detailed logging for debugging


═══════════════════════════════════════════════════════════════════
                    DEPLOYMENT ARCHITECTURE
═══════════════════════════════════════════════════════════════════

┌─────────────────────────────────────────────────────────────────┐
│                         RAILWAY.APP                              │
│                                                                   │
│  ┌────────────────────┐         ┌──────────────────────┐       │
│  │                    │         │                      │       │
│  │  Backend Service   │◄────────┤  PostgreSQL Plugin   │       │
│  │                    │         │                      │       │
│  │  - Node.js Runtime │         │  - Managed Database  │       │
│  │  - Auto-scaling    │         │  - Automatic Backups │       │
│  │  - SSL/HTTPS       │         │  - Connection Pooling│       │
│  │  - Environment Vars│         │  - Railway Internal  │       │
│  │  - Health Checks   │         │    Network           │       │
│  │                    │         │                      │       │
│  └─────────┬──────────┘         └──────────────────────┘       │
│            │                                                     │
│            │ Public URL:                                        │
│            │ https://restaurant-pos-backend.up.railway.app     │
│            │                                                     │
└────────────┼─────────────────────────────────────────────────────┘
             │
             │ HTTPS
             │
    ┌────────▼──────────┐
    │                   │
    │  Frontend (Vite)  │
    │  on Railway       │
    │                   │
    └───────────────────┘


═══════════════════════════════════════════════════════════════════
                      INTEGRATION POINTS
═══════════════════════════════════════════════════════════════════

Frontend Integration:
  src/utils/config.js:
    export const API_BASE_URL = 'https://your-backend.up.railway.app/api'

  All frontend services already implemented:
    - TapoSmartPlugService.js → uses /api/devices
    - PrinterService.js → uses /api/printers
    - SessionTracker.jsx → uses /api/sessions + /api/payments

Smart Devices (Future):
  - Tapo Cloud API integration (optional)
  - Local network device discovery
  - Real-time device status updates

Printer Integration (Future):
  - ESC/POS protocol for thermal printers
  - Network printer support (port 9100)
  - USB printer support (node-usb)
  - Bluetooth printer support

Payment Gateway (Future):
  - Stripe/Razorpay integration
  - Card payment processing
  - UPI payment verification
  - Digital wallet integration


═══════════════════════════════════════════════════════════════════
                  MONITORING & OBSERVABILITY
═══════════════════════════════════════════════════════════════════

Built-in:
  - Morgan HTTP logging (all requests)
  - Console error logging
  - Database query logging
  - Health check endpoint (/health)

Recommended (Future):
  - Sentry for error tracking
  - LogRocket for session replay
  - Datadog for APM
  - Railway metrics dashboard


═══════════════════════════════════════════════════════════════════

Built with Express.js, PostgreSQL, and modern best practices.
Location: /root/restaurant-pos-backend
Ready for production deployment!

═══════════════════════════════════════════════════════════════════
