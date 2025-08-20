# Zinduka Risk Assessment Platform

A comprehensive risk management system for financial institutions, built with React frontend and Express.js backend.

## Features

- **Risk Assessment Engine**: Advanced algorithms for loan risk evaluation
- **Dashboard Analytics**: Real-time insights and reporting
- **Document Management**: Secure file upload and processing
- **User Management**: Role-based access control
- **API Integration**: RESTful APIs for third-party integrations

## Tech Stack

- **Frontend**: React 18, Material-UI, Recharts
- **Backend**: Node.js, Express.js
- **Database**: Supabase (PostgreSQL)
- **Authentication**: JWT
- **File Storage**: Local/Cloud storage

## Quick Start

### Prerequisites

- Node.js 18+ and npm 8+
- Supabase account and project

### Local Development

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd zinduka-risk-platform
   npm install
   npm run install-frontend
   ```

2. **Environment setup**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start development servers**:
   ```bash
   # Backend (port 3001)
   npm run dev
   
   # Frontend (port 3000) - in another terminal
   cd frontend
   npm start
   ```

## Deployment to Render

### Step 1: Prepare Your Repository

1. **Push your code to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

### Step 2: Deploy Backend on Render

1. **Create a new Web Service**:
   - Go to [Render Dashboard](https://dashboard.render.com)
   - Click "New" → "Web Service"
   - Connect your GitHub repository
   - Select the `zinduka-risk-platform` repository

2. **Configure the service**:
   - **Name**: `zinduka-risk-backend`
   - **Environment**: `Node`
   - **Region**: Choose closest to your users
   - **Branch**: `main`
   - **Root Directory**: Leave empty (uses root)
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

3. **Set Environment Variables**:
   ```
   NODE_ENV=production
   PORT=10000
   JWT_SECRET=your-super-secret-jwt-key-here
   SUPABASE_URL=your-supabase-project-url
   SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   CORS_ORIGIN=https://your-frontend-domain.onrender.com
   BCRYPT_SALT_ROUNDS=12
   MOCK_MODE=false
   ```

4. **Deploy**: Click "Create Web Service"

### Step 3: Deploy Frontend on Render

1. **Create another Web Service**:
   - Click "New" → "Web Service"
   - Connect the same GitHub repository

2. **Configure the frontend service**:
   - **Name**: `zinduka-risk-frontend`
   - **Environment**: `Node`
   - **Region**: Same as backend
   - **Branch**: `main`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npx serve -s build -l 10000`

3. **Set Environment Variables**:
   ```
   NODE_ENV=production
   REACT_APP_API_URL=https://your-backend-service.onrender.com
   ```

4. **Deploy**: Click "Create Web Service"

### Step 4: Configure CORS

Update your backend's CORS_ORIGIN environment variable with your frontend URL:
```
CORS_ORIGIN=https://your-frontend-service.onrender.com
```

### Step 5: Set up Database

1. **Supabase Setup**:
   - Create tables for users, applications, documents, etc.
   - Set up Row Level Security (RLS) policies
   - Configure authentication if needed

2. **Update Environment Variables**:
   - Add your Supabase credentials to both services

## Alternative Deployment Options

### Railway
1. Connect GitHub repository
2. Deploy backend and frontend as separate services
3. Set environment variables

### Heroku
1. Create two apps (backend and frontend)
2. Set buildpacks and environment variables
3. Deploy using Git or GitHub integration

### Netlify (Frontend only)
1. Connect GitHub repository
2. Set build command: `cd frontend && npm run build`
3. Set publish directory: `frontend/build`

## Environment Variables Reference

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Server port | Yes |
| `NODE_ENV` | Environment mode | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | Yes |
| `CORS_ORIGIN` | Allowed CORS origins | Yes |
| `BCRYPT_SALT_ROUNDS` | Password hashing rounds | No (default: 12) |
| `MOCK_MODE` | Enable mock data mode | No (default: false) |

## API Endpoints

- `GET /api/health` - Health check
- `POST /api/auth/login` - User authentication
- `POST /api/applications` - Create loan application
- `GET /api/applications` - List applications
- `POST /api/documents/upload` - Upload documents
- `GET /api/risk-assessment/:id` - Get risk assessment

## Support

For deployment issues or questions, please check:
1. Render logs in the dashboard
2. Environment variable configuration
3. Database connectivity
4. CORS settings

## License

MIT License - see LICENSE file for details.