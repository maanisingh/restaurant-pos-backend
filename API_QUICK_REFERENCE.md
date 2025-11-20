# API Quick Reference Card

## Base URL
```
Development: http://localhost:6100/api
Production:  https://your-backend.up.railway.app/api
```

## Authentication Header
```
Authorization: Bearer <jwt_token>
```

## Quick Test Commands

### 1. Health Check (No Auth)
```bash
curl http://localhost:6100/health
```

### 2. Login
```bash
curl -X POST http://localhost:6100/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Save the token from response
export TOKEN="your_jwt_token_here"
```

### 3. Get All Tables
```bash
curl http://localhost:6100/api/tables \
  -H "Authorization: Bearer $TOKEN"
```

### 4. Start Session
```bash
curl -X POST http://localhost:6100/api/sessions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"table_id":1,"hourly_rate":50.00}'
```

### 5. Process Payment
```bash
curl -X POST http://localhost:6100/api/payments \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"session_id":1,"amount":100.00,"payment_method":"cash"}'
```

### 6. Control Device
```bash
curl -X POST http://localhost:6100/api/devices/1/control \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"action":"on"}'
```

## Common Responses

### Success
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}
```

### Error
```json
{
  "success": false,
  "message": "Error description"
}
```

### Unauthorized
```json
{
  "success": false,
  "message": "No token provided. Please login first."
}
```

## Payment Methods
- `cash` - Cash payment
- `card` - Card payment
- `upi` - UPI payment
- `wallet` - Digital wallet

## User Roles
- `admin` - Full access
- `staff` - Normal operations
- `user` - Basic access

## Table Status
- `available` - Ready for customers
- `occupied` - Currently in use
- `reserved` - Reserved for customer
- `maintenance` - Out of service

## Session Status
- `active` - Session ongoing
- `ended` - Session completed
- `paid` - Payment received
- `cancelled` - Session cancelled

## Device Types
- `plug` - Smart plug (P100, P110, P115)
- `bulb` - Smart bulb (L510, L530, L630)
- `strip` - Power strip

## Device Actions
- `on` - Turn on
- `off` - Turn off
- `toggle` - Toggle state
- `brightness` - Set brightness (0-100)
- `color_temp` - Set color temperature (2500-6500K)

## Printer Types
- `thermal` - Thermal printer
- `network` - Network printer
- `usb` - USB printer
- `bluetooth` - Bluetooth printer

## HTTP Status Codes

- `200` - OK
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (no/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

## Common Query Parameters

### Pagination
```
?page=1&limit=20
```

### Filtering
```
?status=active
?payment_method=cash
?from_date=2025-01-01
?to_date=2025-12-31
```

### Sorting
```
?sort=created_at
?order=desc
```

## Environment Setup

### Required Variables
```env
DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_SECRET=your-secret-key-32-characters-minimum
NODE_ENV=production
CORS_ORIGIN=https://your-frontend.com
```

### Optional Variables
```env
PORT=6100
JWT_EXPIRE=7d
HOURLY_RATE=50.00
CURRENCY=INR
TIMEZONE=Asia/Kolkata
```

## Postman Collection

Import this as a Postman collection:

```json
{
  "info": {
    "name": "Restaurant POS API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "auth": {
    "type": "bearer",
    "bearer": [
      {
        "key": "token",
        "value": "{{jwt_token}}",
        "type": "string"
      }
    ]
  },
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:6100/api"
    },
    {
      "key": "jwt_token",
      "value": ""
    }
  ]
}
```

## Database Quick Commands

### Connect
```bash
psql $DATABASE_URL
```

### Run Migration
```bash
psql $DATABASE_URL -f migrations/001_initial_schema.sql
```

### Add Seed Data
```bash
psql $DATABASE_URL -f seeds/seed.sql
```

### Backup
```bash
pg_dump $DATABASE_URL > backup.sql
```

### Restore
```bash
psql $DATABASE_URL < backup.sql
```

## Useful SQL Queries

### Active Sessions
```sql
SELECT * FROM sessions WHERE status = 'active';
```

### Today's Revenue
```sql
SELECT SUM(amount) FROM payments
WHERE payment_status = 'completed'
AND DATE(payment_date) = CURRENT_DATE;
```

### Online Devices
```sql
SELECT * FROM smart_devices WHERE status = 'online';
```

### Available Tables
```sql
SELECT * FROM restaurant_tables WHERE status = 'available';
```

## Troubleshooting

### Can't Connect to Database
```bash
# Check connection
psql $DATABASE_URL -c "SELECT NOW();"

# Check if PostgreSQL is running
pg_isready
```

### Port Already in Use
```bash
# Find process
lsof -i :6100

# Kill process
kill -9 <PID>
```

### JWT Token Invalid
```bash
# Check token expiration
# Login again to get new token
```

### CORS Error
```bash
# Add your frontend URL to CORS_ORIGIN
export CORS_ORIGIN="https://your-frontend.com"
```

## Production Checklist

- [ ] Change default admin password
- [ ] Set strong JWT_SECRET (32+ chars)
- [ ] Configure CORS_ORIGIN with actual frontend URL
- [ ] Enable HTTPS
- [ ] Set NODE_ENV=production
- [ ] Run database migrations
- [ ] Test all endpoints
- [ ] Set up monitoring
- [ ] Configure backups
- [ ] Review security settings

## Support

- **Docs:** /root/restaurant-pos-backend/README.md
- **Deployment:** /root/restaurant-pos-backend/DEPLOYMENT.md
- **GitHub:** https://github.com/maanisingh/restaurant-pos-backend

---

**Print this card for quick reference!**
