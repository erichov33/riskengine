# Deploy Zinduka Risk Platform to Render

## Quick Deployment Guide

### Prerequisites
- GitHub account
- Render account (free tier available)
- Supabase account for database

### Step 1: Push to GitHub

```bash
# Initialize git repository
git init
git add .
git commit -m "Initial commit - Zinduka Risk Platform"

# Add your GitHub repository
git remote add origin https://github.com/yourusername/zinduka-risk-platform.git
git push -u origin main
```

### Step 2: Deploy Backend

1. **Go to Render Dashboard**: https://dashboard.render.com
2. **Click "New" → "Web Service"**
3. **Connect GitHub repository**
4. **Configure Backend Service**:
   - **Name**: `zinduka-risk-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Plan**: Free

5. **Add Environment Variables**:
   ```
   NODE_ENV=production
   PORT=10000
   JWT_SECRET=your-super-secret-jwt-key-minimum-32-characters
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   CORS_ORIGIN=*
   BCRYPT_SALT_ROUNDS=12
   MOCK_MODE=false
   ```

6. **Click "Create Web Service"**

### Step 3: Deploy Frontend

1. **Create another Web Service**
2. **Connect same GitHub repository**
3. **Configure Frontend Service**:
   - **Name**: `zinduka-risk-frontend`
   - **Environment**: `Node`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npx serve -s build -l 10000`
   - **Plan**: Free

4. **Add Environment Variables**:
   ```
   NODE_ENV=production
   REACT_APP_API_URL=https://your-backend-service.onrender.com
   ```

5. **Click "Create Web Service"**

### Step 4: Update CORS Settings

After both services are deployed:
1. Copy your frontend URL from Render
2. Update backend's `CORS_ORIGIN` environment variable:
   ```
   CORS_ORIGIN=https://your-frontend-service.onrender.com
   ```
3. Redeploy backend service

### Step 5: Test Deployment

1. **Backend Health Check**:
   ```bash
   curl https://your-backend-service.onrender.com/api/health
   ```

2. **Frontend Access**:
   - Open: https://your-frontend-service.onrender.com
   - Should load the Zinduka Risk Platform interface

### Troubleshooting

**Common Issues:**

1. **Build Failures**:
   - Check Render logs in dashboard
   - Verify Node.js version compatibility
   - Ensure all dependencies are listed in package.json

2. **CORS Errors**:
   - Update CORS_ORIGIN with exact frontend URL
   - No trailing slashes in URLs

3. **Database Connection**:
   - Verify Supabase credentials
   - Check Supabase project is active
   - Test connection from Render logs

4. **Environment Variables**:
   - All required variables are set
   - No extra spaces in values
   - JWT_SECRET is at least 32 characters

### Free Tier Limitations

- **Sleep Mode**: Services sleep after 15 minutes of inactivity
- **Build Time**: 500 build minutes per month
- **Bandwidth**: 100GB per month
- **Cold Starts**: ~30 seconds wake-up time

### Production Considerations

1. **Upgrade to Paid Plan** for:
   - No sleep mode
   - Faster builds
   - Custom domains
   - More resources

2. **Database Scaling**:
   - Monitor Supabase usage
   - Consider Render PostgreSQL for high traffic

3. **Monitoring**:
   - Set up Render alerts
   - Monitor application logs
   - Track performance metrics

### Support

- **Render Docs**: https://render.com/docs
- **Render Community**: https://community.render.com
- **Supabase Docs**: https://supabase.com/docs

---

**Your services will be available at**:
- Backend: `https://zinduka-risk-backend.onrender.com`
- Frontend: `https://zinduka-risk-frontend.onrender.com`

**Deployment typically takes 5-10 minutes per service.**