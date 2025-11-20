# Restaurant POS Backend

Complete Node.js/Express backend for Restaurant POS system with smart device control, thermal printing, and payment processing.

## Features

- JWT-based authentication with role-based access control
- Complete CRUD operations for tables, sessions, and payments
- Smart device (Tapo) management and control
- Thermal printer integration
- Admin dashboard with analytics
- PostgreSQL database with proper indexing
- RESTful API design
- Comprehensive error handling
- Input validation

## Tech Stack

- **Runtime:** Node.js 18+
- **Framework:** Express.js 4.x
- **Database:** PostgreSQL 14+
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcryptjs
- **Validation:** express-validator
- **Security:** helmet, cors

## Project Structure

```
restaurant-pos-backend/
├── src/
│   ├── config/
│   │   ├── config.js          # Environment configuration
│   │   └── database.js         # PostgreSQL connection
│   ├── middleware/
│   │   ├── auth.js             # JWT authentication
│   │   ├── errorHandler.js    # Global error handling
│   │   └── validate.js         # Request validation
│   ├── models/                 # (Future: Sequelize/TypeORM models)
│   ├── routes/
│   │   ├── auth.js             # Authentication routes
│   │   ├── tables.js           # Table management
│   │   ├── sessions.js         # Session management
│   │   ├── payments.js         # Payment processing
│   │   ├── devices.js          # Smart device control
│   │   ├── printers.js         # Printer management
│   │   └── admin.js            # Admin dashboard
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── tableController.js
│   │   ├── sessionController.js
│   │   ├── paymentController.js
│   │   ├── deviceController.js
│   │   ├── printerController.js
│   │   └── adminController.js
│   └── utils/
│       ├── jwt.js              # JWT utilities
│       ├── bcrypt.js           # Password hashing
│       └── receiptGenerator.js # Receipt formatting
├── migrations/
│   └── 001_initial_schema.sql  # Database schema
├── seeds/
│   └── seed.sql                # Test data
├── .env                        # Environment variables
├── .env.example                # Environment template
├── .gitignore
├── package.json
├── railway.json                # Railway deployment config
├── server.js                   # Entry point
└── README.md
```

## Installation

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 14+
- Git

### Setup Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/maanisingh/restaurant-pos-backend.git
   cd restaurant-pos-backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your database credentials and settings
   ```

4. **Set up database:**
   ```bash
   # Create PostgreSQL database
   createdb restaurant_pos

   # Run migrations
   psql -d restaurant_pos -f migrations/001_initial_schema.sql

   # (Optional) Add seed data for testing
   psql -d restaurant_pos -f seeds/seed.sql
   ```

5. **Start the server:**
   ```bash
   # Development mode (with nodemon)
   npm run dev

   # Production mode
   npm start
   ```

6. **Verify installation:**
   ```bash
   curl http://localhost:6100/health
   ```

## Environment Variables

```env
# Server
PORT=6100
NODE_ENV=production

# Database
DATABASE_URL=postgresql://user:password@host:5432/database

# JWT
JWT_SECRET=your-super-secret-key-minimum-32-characters
JWT_EXPIRE=7d

# CORS
CORS_ORIGIN=https://your-frontend.com,http://localhost:5173

# Application
HOURLY_RATE=50.00
CURRENCY=INR
TIMEZONE=Asia/Kolkata
```

## API Documentation

Base URL: `http://localhost:6100/api`

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "user",
  "full_name": "John Doe"
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "john_doe",
  "password": "password123"
}

Response:
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Get Current User
```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Tables Endpoints

#### Get All Tables
```http
GET /api/tables
Authorization: Bearer <token>
```

#### Create Table
```http
POST /api/tables
Authorization: Bearer <token>
Content-Type: application/json

{
  "table_number": 1,
  "capacity": 4,
  "location": "Main Hall",
  "description": "Window seat"
}
```

#### Get Table Status
```http
GET /api/tables/:id/status
Authorization: Bearer <token>
```

### Sessions Endpoints

#### Start Session
```http
POST /api/sessions
Authorization: Bearer <token>
Content-Type: application/json

{
  "table_id": 1,
  "hourly_rate": 50.00,
  "notes": "Birthday party"
}
```

#### Get Active Sessions
```http
GET /api/sessions/active
Authorization: Bearer <token>
```

#### End Session
```http
PUT /api/sessions/:id/end
Authorization: Bearer <token>
```

### Payments Endpoints

#### Process Payment
```http
POST /api/payments
Authorization: Bearer <token>
Content-Type: application/json

{
  "session_id": 1,
  "amount": 100.00,
  "payment_method": "cash",
  "transaction_id": "TXN123"
}
```

#### Generate Receipt
```http
POST /api/payments/:id/receipt?format=html
Authorization: Bearer <token>
```

### Smart Devices Endpoints

#### Get All Devices
```http
GET /api/devices
Authorization: Bearer <token>
```

#### Control Device
```http
POST /api/devices/:id/control
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "on"  // on, off, toggle, brightness
}
```

#### Get Device Energy Usage
```http
GET /api/devices/:id/energy
Authorization: Bearer <token>
```

### Printers Endpoints

#### Get All Printers
```http
GET /api/printers
Authorization: Bearer <token>
```

#### Print Receipt
```http
POST /api/printers/print-receipt
Authorization: Bearer <token>
Content-Type: application/json

{
  "payment_id": 1,
  "printer_id": 1  // optional, uses default if not specified
}
```

### Admin Endpoints

#### Get Dashboard Stats
```http
GET /api/admin/stats
Authorization: Bearer <token>
```

#### Get Revenue Report
```http
GET /api/admin/revenue?period=week
Authorization: Bearer <token>
```

#### Get Usage Analytics
```http
GET /api/admin/usage?period=month
Authorization: Bearer <token>
```

## Database Schema

### Key Tables

- **users** - User accounts with roles
- **restaurant_tables** - Restaurant tables configuration
- **smart_devices** - Tapo smart devices (plugs, bulbs)
- **sessions** - Customer sessions at tables
- **payments** - Payment records
- **printer_configs** - Thermal printer configurations

See `migrations/001_initial_schema.sql` for complete schema.

## Deployment

### Railway Deployment

1. **Install Railway CLI:**
   ```bash
   npm i -g @railway/cli
   ```

2. **Login to Railway:**
   ```bash
   railway login
   ```

3. **Create new project:**
   ```bash
   railway init
   ```

4. **Add PostgreSQL:**
   ```bash
   railway add postgresql
   ```

5. **Set environment variables:**
   ```bash
   railway variables set JWT_SECRET=your-secret-key
   railway variables set NODE_ENV=production
   # Add other variables from .env.example
   ```

6. **Run migrations:**
   ```bash
   railway run psql < migrations/001_initial_schema.sql
   ```

7. **Deploy:**
   ```bash
   railway up
   ```

8. **Get URL:**
   ```bash
   railway domain
   ```

## Default Credentials

After running migrations, a default admin user is created:

- **Username:** `admin`
- **Password:** `admin123`
- **Email:** `admin@restaurant.com`

**Important:** Change these credentials immediately in production!

## Security Best Practices

1. Change default admin password
2. Use strong JWT secret (minimum 32 characters)
3. Enable HTTPS in production
4. Set proper CORS origins
5. Keep dependencies updated
6. Use environment variables for sensitive data
7. Implement rate limiting (optional)
8. Regular security audits

## Testing

### Manual Testing with curl

```bash
# Health check
curl http://localhost:6100/health

# Register user
curl -X POST http://localhost:6100/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@test.com","password":"test123"}'

# Login
curl -X POST http://localhost:6100/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"test","password":"test123"}'

# Get tables (replace TOKEN)
curl http://localhost:6100/api/tables \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Troubleshooting

### Database Connection Issues

```bash
# Check PostgreSQL is running
pg_isready

# Check connection string
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL -c "SELECT NOW();"
```

### Port Already in Use

```bash
# Find process using port 6100
lsof -i :6100

# Kill process
kill -9 <PID>
```

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - see LICENSE file for details

## Author

Maani Singh

## Support

For issues and questions:
- GitHub Issues: https://github.com/maanisingh/restaurant-pos-backend/issues
- Email: support@alexandratechlab.com

## Related Projects

- **Frontend:** https://github.com/maanisingh/restaurant-pos-tapo
- **Live Demo:** https://restaurant.alexandratechlab.com

---

Made with ❤️ for Restaurant POS System
