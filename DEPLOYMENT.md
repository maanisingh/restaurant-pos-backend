# Deployment Guide - Restaurant POS Backend

## Quick Deployment to Railway

### Step 1: Prepare Repository

```bash
# Already done! Git repository is initialized and committed
cd /root/restaurant-pos-backend
git log --oneline  # Verify commit
```

### Step 2: Create GitHub Repository

1. Go to https://github.com/new
2. Repository name: `restaurant-pos-backend`
3. Description: "Complete Node.js/Express backend for Restaurant POS"
4. Make it Public (or Private if you prefer)
5. **DO NOT** initialize with README, .gitignore, or license (we already have these)
6. Click "Create repository"

### Step 3: Push to GitHub

```bash
cd /root/restaurant-pos-backend

# Add remote (replace 'maanisingh' with your username)
git remote add origin https://github.com/maanisingh/restaurant-pos-backend.git

# Push to GitHub
git branch -M main
git push -u origin main
```

### Step 4: Deploy to Railway

#### Option A: Railway CLI (Recommended)

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login to Railway
railway login

# Initialize project (in /root/restaurant-pos-backend)
cd /root/restaurant-pos-backend
railway init

# Add PostgreSQL database
railway add postgresql

# Deploy
railway up

# Set environment variables
railway variables set JWT_SECRET="$(openssl rand -base64 32)"
railway variables set NODE_ENV=production
railway variables set CORS_ORIGIN="https://restaurant.alexandratechlab.com,https://restaurant-pos-tapo-production.up.railway.app"

# Run database migrations
railway run psql < migrations/001_initial_schema.sql

# (Optional) Add seed data
railway run psql < seeds/seed.sql

# Get your deployment URL
railway domain

# Open in browser
railway open
```

#### Option B: Railway Web Dashboard

1. Go to https://railway.app/
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Connect your GitHub account
5. Select `restaurant-pos-backend` repository
6. Railway will auto-detect Node.js and deploy

**Add PostgreSQL:**
1. Click "New" → "Database" → "Add PostgreSQL"
2. Railway automatically sets `DATABASE_URL` environment variable

**Set Environment Variables:**
1. Click on your service → "Variables" tab
2. Add these variables:
   - `JWT_SECRET`: Generate strong secret (32+ characters)
   - `NODE_ENV`: `production`
   - `CORS_ORIGIN`: Your frontend URLs (comma-separated)
   - `HOURLY_RATE`: `50.00`
   - `CURRENCY`: `INR`
   - `TIMEZONE`: `Asia/Kolkata`

**Run Migrations:**
1. Click on PostgreSQL database → "Connect" tab
2. Copy "PSQL Command"
3. Run in terminal:
   ```bash
   # Paste the PSQL command, then:
   \i /root/restaurant-pos-backend/migrations/001_initial_schema.sql
   ```

### Step 5: Get Your Backend URL

After deployment, Railway will provide a URL like:
```
https://restaurant-pos-backend-production.up.railway.app
```

### Step 6: Update Frontend Configuration

Update your frontend to use the new backend URL:

```bash
# In your frontend repository
cd /root/Restaurant-light-control2

# Edit the config file
nano src/utils/config.js
```

Change the API_BASE_URL to your new Railway URL:
```javascript
export const API_BASE_URL = 'https://restaurant-pos-backend-production.up.railway.app/api';
```

Commit and push:
```bash
git add src/utils/config.js
git commit -m "Update API endpoint to our own backend"
git push
```

### Step 7: Test Your Backend

```bash
# Replace with your Railway URL
export BACKEND_URL="https://your-backend.up.railway.app"

# Health check
curl $BACKEND_URL/health

# API info
curl $BACKEND_URL/api

# Login with default admin
curl -X POST $BACKEND_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Get token from response and test authenticated endpoint
export TOKEN="your_jwt_token_here"
curl $BACKEND_URL/api/tables \
  -H "Authorization: Bearer $TOKEN"
```

## Environment Variables Reference

### Required Variables

```env
# Railway sets these automatically
DATABASE_URL=postgresql://...  # Set by Railway PostgreSQL plugin
PORT=6100                       # Railway uses dynamic port

# You must set these
JWT_SECRET=your-secret-key-minimum-32-characters
NODE_ENV=production
CORS_ORIGIN=https://restaurant.alexandratechlab.com
```

### Optional Variables

```env
JWT_EXPIRE=7d
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100
HOURLY_RATE=50.00
CURRENCY=INR
TIMEZONE=Asia/Kolkata
```

## Post-Deployment Checklist

- [ ] Backend deployed successfully to Railway
- [ ] PostgreSQL database created and connected
- [ ] Database migrations run successfully
- [ ] Environment variables configured
- [ ] Health check endpoint returns 200 OK
- [ ] Default admin user can login
- [ ] API endpoints return proper responses
- [ ] CORS configured for your frontend domain
- [ ] Frontend updated to use new backend URL
- [ ] Frontend can authenticate and make API calls
- [ ] Changed default admin password
- [ ] Enabled HTTPS (Railway does this automatically)
- [ ] Set up monitoring/logging (optional)

## Troubleshooting

### Build Fails

```bash
# Check Railway logs
railway logs

# Common issues:
# - Missing dependencies: Check package.json
# - Node version: Add "engines" to package.json
# - Build command: Check railway.json
```

### Database Connection Fails

```bash
# Verify DATABASE_URL is set
railway variables get DATABASE_URL

# Test connection
railway run node -e "const { Pool } = require('pg'); const pool = new Pool({connectionString: process.env.DATABASE_URL, ssl: {rejectUnauthorized: false}}); pool.query('SELECT NOW()').then(res => console.log('Connected:', res.rows[0])).catch(err => console.error('Error:', err));"
```

### CORS Errors

```bash
# Make sure CORS_ORIGIN includes your frontend URL
railway variables set CORS_ORIGIN="https://restaurant.alexandratechlab.com,https://restaurant-pos-tapo-production.up.railway.app,http://localhost:5173"
```

### 502 Bad Gateway

```bash
# Check if server is listening on PORT from environment
# Railway sets PORT dynamically
railway logs | grep "Server running"
```

## Rollback

If something goes wrong:

```bash
# View deployments
railway deployments

# Rollback to previous deployment
railway rollback
```

## Monitoring

### View Logs

```bash
# Real-time logs
railway logs --follow

# Filter by service
railway logs --service backend
```

### Check Metrics

1. Go to Railway dashboard
2. Click on your service
3. View "Metrics" tab for CPU, Memory, Network usage

## Scaling

Railway automatically scales based on load. To adjust:

1. Go to service settings
2. Adjust resources (Pro plan required for custom scaling)

## Backup Database

```bash
# Export database
railway run pg_dump > backup.sql

# Import database
railway run psql < backup.sql
```

## Security Recommendations

1. **Change Default Admin Password Immediately:**
   ```bash
   curl -X PUT $BACKEND_URL/api/auth/change-password \
     -H "Authorization: Bearer $ADMIN_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"currentPassword":"admin123","newPassword":"NewSecurePassword123!"}'
   ```

2. **Rotate JWT Secret Periodically**

3. **Enable 2FA for Railway Account**

4. **Set Up Monitoring Alerts**

5. **Regular Security Audits:**
   ```bash
   npm audit
   npm audit fix
   ```

## Next Steps

1. Set up CI/CD with GitHub Actions (optional)
2. Add automated testing
3. Set up error tracking (Sentry, LogRocket)
4. Configure custom domain
5. Add API documentation (Swagger/OpenAPI)
6. Implement rate limiting
7. Add request logging
8. Set up database backups

## Support

- Railway Docs: https://docs.railway.app/
- GitHub Issues: https://github.com/maanisingh/restaurant-pos-backend/issues

---

Happy Deploying! 🚀
