y# Zinduka Risk Platform - Deployment Guide

## Vercel Deployment

This project is configured for deployment on Vercel with both backend (Node.js) and frontend (React) components.

### Prerequisites

1. Vercel account (sign up at [vercel.com](https://vercel.com))
2. Node.js 18+ installed
3. Git repository (GitHub, GitLab, or Bitbucket)

### Environment Variables

Before deploying, set up the following environment variables in your Vercel dashboard:

```bash
# Server Configuration
PORT=3000
NODE_ENV=production
API_VERSION=v1
CORS_ORIGIN=https://your-domain.vercel.app

# Supabase Configuration (replace with your actual values)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
JWT_EXPIRES_IN=7d
JWT_COOKIE_EXPIRES_IN=7

# File Upload Configuration
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/jpg,application/pdf

# External API Configuration
MOCK_OCR_ENABLED=false
MOCK_FACIAL_RECOGNITION_ENABLED=false
MOCK_LIVENESS_DETECTION_ENABLED=false
MOCK_SANCTIONS_SCREENING_ENABLED=false

# Production API URLs (replace with your actual endpoints)
OCR_API_URL=https://your-ocr-api.com
FACIAL_RECOGNITION_API_URL=https://your-facial-api.com
LIVENESS_DETECTION_API_URL=https://your-liveness-api.com
SANCTIONS_SCREENING_API_URL=https://your-sanctions-api.com
PEP_SCREENING_API_URL=https://your-pep-api.com

# ML Model Configuration
ML_MODEL_ENABLED=true
ML_MODEL_ENDPOINT=https://your-ml-api.com
ML_MODEL_API_KEY=your_ml_api_key

# Logging Configuration
LOG_LEVEL=info
LOG_FILE_MAX_SIZE=20m
LOG_FILE_MAX_FILES=14d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_SKIP_SUCCESSFUL_REQUESTS=false
```

### Deployment Methods

#### Method 1: Git Integration (Recommended)

1. Push your code to a Git repository
2. Connect your repository to Vercel:
   - Go to [vercel.com/dashboard](https://vercel.com/dashboard)
   - Click "New Project"
   - Import your Git repository
   - Configure environment variables
   - Deploy

#### Method 2: CLI Deployment

1. Install dependencies:
   ```bash
   npm install
   cd frontend && npm install && cd ..
   ```

2. Deploy to production:
   ```bash
   npm run deploy
   ```

3. Deploy preview (for testing):
   ```bash
   npm run deploy:preview
   ```

### Project Structure

```
├── server.js              # Backend entry point
├── vercel.json            # Vercel configuration
├── frontend/              # React frontend
│   ├── package.json
│   └── src/
├── src/                   # Backend source
│   ├── routes/
│   ├── services/
│   └── middleware/
└── package.json           # Backend dependencies
```

### Vercel Configuration

The `vercel.json` file configures:
- Backend API routes (`/api/*`) → Node.js serverless function
- Frontend routes → Static React build
- Health check endpoint (`/health`)
- Environment variables
- Function timeout settings

### Post-Deployment

1. **Test the deployment:**
   - Frontend: `https://your-project.vercel.app`
   - API Health: `https://your-project.vercel.app/health`
   - API Docs: `https://your-project.vercel.app/api/docs`

2. **Configure your database:**
   - Set up Supabase tables using the migration scripts
   - Update environment variables with production database URLs

3. **Set up monitoring:**
   - Configure Vercel Analytics
   - Set up error tracking (Sentry, LogRocket, etc.)
   - Monitor API performance

### Troubleshooting

#### Common Issues:

1. **Build Failures:**
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Review build logs in Vercel dashboard

2. **API Errors:**
   - Verify environment variables are set correctly
   - Check function timeout limits
   - Review serverless function logs

3. **Database Connection:**
   - Ensure Supabase URLs are correct
   - Verify API keys have proper permissions
   - Check network connectivity

### Security Considerations

1. **Environment Variables:**
   - Never commit sensitive keys to Git
   - Use Vercel's environment variable encryption
   - Rotate keys regularly

2. **CORS Configuration:**
   - Set `CORS_ORIGIN` to your production domain
   - Avoid using wildcards in production

3. **Rate Limiting:**
   - Configure appropriate rate limits
   - Monitor for abuse patterns

### Support

For deployment issues:
1. Check Vercel documentation: [vercel.com/docs](https://vercel.com/docs)
2. Review function logs in Vercel dashboard
3. Test locally with `npm run dev` first

---

**Note:** This deployment guide assumes you have proper Supabase setup and external API integrations configured. For development/testing, you can use the mock APIs by setting the appropriate environment variables.