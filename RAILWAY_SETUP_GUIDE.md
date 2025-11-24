# Railway Deployment Setup Guide for Restaurant POS

## Project Information
- **Project Name**: BIG POS wallet
- **Project ID**: 78399388-5ebb-4ab0-b1e5-df05e59f7549
- **Project URL**: https://railway.com/project/78399388-5ebb-4ab0-b1e5-df05e59f7549

## Repositories
- **Backend**: https://github.com/maanisingh/restaurant-pos-backend
- **Frontend**: https://github.com/maanisingh/restaurant-pos-frontend

## Setup Steps

### 1. Create PostgreSQL Database Service
1. Go to your Railway project dashboard
2. Click "+ New Service"
3. Select "Database" → "PostgreSQL"
4. Name it: `pos-database`
5. Railway will automatically create a `DATABASE_URL` environment variable

### 2. Create Backend Service
1. Click "+ New Service"
2. Select "GitHub Repo"
3. Choose `maanisingh/restaurant-pos-backend`
4. Railway will auto-detect the configuration from `railway.json`

#### Backend Environment Variables to Set:
```env
DATABASE_URL=${pos-database.DATABASE_URL}
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-minimum-32-characters-long
JWT_EXPIRE=7d
NODE_ENV=production
PORT=6100
CORS_ORIGIN=https://your-frontend-url.up.railway.app,https://restaurant.alexandratechlab.com
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
HOURLY_RATE=50.00
CURRENCY=INR
TIMEZONE=Asia/Kolkata
```

**Important**:
- Replace `${pos-database.DATABASE_URL}` with the actual database URL reference in Railway
- Railway will run migrations automatically via `npm run migrate && npm start`

### 3. Create Frontend Service
1. Click "+ New Service"
2. Select "GitHub Repo"
3. Choose `maanisingh/restaurant-pos-frontend`
4. Railway will auto-detect the configuration from `railway.json`

#### Frontend Environment Variables to Set:
```env
VITE_API_URL=https://your-backend-url.up.railway.app
```

**Important**:
- Replace with your actual backend service URL after it's deployed
- You can find this in the backend service settings → "Networking" → "Public Domain"

### 4. Generate Public Domains
1. Go to each service (backend and frontend)
2. Click "Settings" → "Networking"
3. Click "Generate Domain" to get a `.up.railway.app` URL

### 5. Update CORS Origin
After getting the frontend URL:
1. Go to backend service environment variables
2. Update `CORS_ORIGIN` to include the frontend Railway URL
3. Redeploy the backend service

## Deployment Configuration

### Backend (`railway.json`)
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm run migrate && npm start",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### Frontend (`railway.json`)
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS"
  },
  "deploy": {
    "startCommand": "npm run start",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

## Database Schema
The backend will automatically run migrations on first deployment, creating:
- **users** table (authentication)
- **smart_devices** table (Tapo device control)
- **restaurant_tables** table (table management)
- **sessions** table (table time tracking)
- **payments** table (payment processing)
- **printer_configs** table (receipt printing)

## API Endpoints
Once deployed, the backend will expose:
- `GET /health` - Health check (no auth)
- `GET /api` - API info (no auth)
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/tables` - List all tables (auth required)
- `POST /api/sessions` - Start table session (auth required)
- `GET /api/payments` - Payment history (auth required)
- `GET /api/devices` - List smart devices (auth required)

## Testing Deployment

### Test Backend Health:
```bash
curl https://your-backend-url.up.railway.app/health
```

Expected response:
```json
{
  "success": true,
  "message": "Restaurant POS Backend is running",
  "timestamp": "2025-11-24T...",
  "environment": "production",
  "version": "1.0.0"
}
```

### Test Frontend:
Open `https://your-frontend-url.up.railway.app` in a browser

## Troubleshooting

### Backend won't start
1. Check deployment logs in Railway dashboard
2. Verify DATABASE_URL is correctly set
3. Ensure migrations completed successfully
4. Check that all required environment variables are set

### Frontend shows API errors
1. Verify VITE_API_URL points to correct backend URL
2. Check CORS_ORIGIN in backend includes frontend URL
3. Ensure backend is running (check /health endpoint)

### Database connection fails
1. Verify PostgreSQL service is running
2. Check DATABASE_URL environment variable
3. Ensure database service and backend are in same project

## Next Steps After Deployment
1. Create an admin user via `/api/auth/register`
2. Configure smart devices in the system
3. Set up restaurant tables
4. Test the complete flow: login → start session → end session → payment
