# Poll of the Month - Setup Guide

This guide will walk you through setting up the project locally and deploying to AWS.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Getting reCAPTCHA Keys](#getting-recaptcha-keys)
3. [Local Development Setup](#local-development-setup)
4. [Testing Locally](#testing-locally)
5. [GitHub Setup](#github-setup)
6. [AWS Deployment](#aws-deployment)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before you begin, make sure you have installed:
- **Node.js 18+** - [Download here](https://nodejs.org/)
- **Docker Desktop** - [Download here](https://www.docker.com/products/docker-desktop)
- **Git** - [Download here](https://git-scm.com/downloads)
- **AWS CLI** - [Installation guide](https://aws.amazon.com/cli/)

---

## Getting reCAPTCHA Keys

You need Google reCAPTCHA v3 keys for bot protection.

### Steps:
1. Go to [Google reCAPTCHA Admin Console](https://www.google.com/recaptcha/admin)
2. Click **"+"** to create a new site
3. Fill in the form:
   - **Label**: Poll of the Month
   - **reCAPTCHA type**: Choose **reCAPTCHA v3**
   - **Domains**: Add `pollofthemonth.com` and `localhost` (for testing)
4. Accept terms and click **Submit**
5. Copy both keys:
   - **Site Key** (public) - for frontend
   - **Secret Key** (private) - for backend

### Save Your Keys:
You'll use these in the next step!

---

## Local Development Setup

### Step 1: Navigate to Project Directory

```bash
cd /Users/ugmacmini/pollofthemonth
```

### Step 2: Create Environment Files

Create a `.env` file in the root directory:

```bash
# Create .env file
cat > .env << 'EOF'
# reCAPTCHA Keys
RECAPTCHA_SECRET_KEY=your-secret-key-here
REACT_APP_RECAPTCHA_SITE_KEY=your-site-key-here

# Admin Secret (choose a strong password)
ADMIN_SECRET=your-strong-admin-password
EOF
```

**Important**: Replace the placeholder values with:
- Your actual reCAPTCHA keys from the previous step
- A strong admin password of your choice

### Step 3: Install Dependencies

```bash
# Install dependencies for all services
npm run install:all
```

This will install dependencies for:
- Poll API
- Admin API
- Frontend

### Step 4: Start All Services with Docker

```bash
# Start all services (PostgreSQL, APIs, Frontend)
npm run dev
```

This command:
- Starts PostgreSQL database
- Starts Poll API on port 3001
- Starts Admin API on port 3002
- Starts Frontend on port 3000

**First time?** Docker will build the images, which takes a few minutes.

---

## Testing Locally

### Access the Application

Once all services are running:

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Admin Panel**: [http://localhost:3000/admin](http://localhost:3000/admin)
- **Poll API**: [http://localhost:3001](http://localhost:3001)
- **Admin API**: [http://localhost:3002](http://localhost:3002)

### Create Your First Poll

1. Go to [http://localhost:3000/admin](http://localhost:3000/admin)
2. Enter your admin secret (from `.env` file)
3. Click **"+ Create New Poll"**
4. Fill in:
   - Question: e.g., "Will the Fed raise interest rates in 2025?"
   - Options: Add 2-4 options
   - Start Date: Now
   - End Date: 30 days from now
5. Click **Create Poll**

### Test Voting

1. Go to [http://localhost:3000](http://localhost:3000)
2. You should see your poll
3. Select an option and click **Submit Vote**
4. reCAPTCHA will verify in the background

### View Logs

```bash
# View all service logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f poll-api
docker-compose logs -f frontend
```

### Stop Services

```bash
# Stop all services
npm run dev:down

# Stop and remove all data (fresh start)
npm run dev:clean
```

---

## GitHub Setup

### Step 1: Create GitHub Repository

1. Go to [GitHub](https://github.com)
2. Click **"New Repository"**
3. Name it: `pollofthemonth`
4. Choose **Private** or **Public**
5. **Don't** initialize with README (we already have one)
6. Click **Create Repository**

### Step 2: Push Code to GitHub

```bash
# Add all files
git add .

# Commit
git commit -m "Initial commit: Poll of the Month microservices application

- Poll API with reCAPTCHA v3 protection
- Admin API with authentication
- React frontend with dark mode
- Docker Compose setup for local development
- PostgreSQL database schema

🤖 Generated with Claude Code
Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"

# Add GitHub remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/pollofthemonth.git

# Push to GitHub
git push -u origin main
```

### Step 3: Add Secrets to GitHub

For CI/CD to work, add these secrets:

1. Go to your GitHub repo
2. Click **Settings** > **Secrets and variables** > **Actions**
3. Click **New repository secret** and add:

| Secret Name | Value |
|------------|-------|
| `AWS_ACCESS_KEY_ID` | Your AWS access key |
| `AWS_SECRET_ACCESS_KEY` | Your AWS secret key |
| `RECAPTCHA_SECRET_KEY` | Your reCAPTCHA secret key |
| `REACT_APP_RECAPTCHA_SITE_KEY` | Your reCAPTCHA site key |
| `ADMIN_SECRET` | Your admin password |

---

## AWS Deployment

### Architecture Overview

Your application will be deployed with:
- **VPC**: Isolated network for your resources
- **ECS Fargate**: Serverless containers for your services
- **Application Load Balancer (ALB)**: Routes traffic to services
- **RDS PostgreSQL**: Managed database
- **ECR**: Docker image registry
- **Route53**: DNS for pollofthemonth.com
- **Certificate Manager**: Free SSL certificate

### Step 1: Verify AWS CLI Setup

```bash
# Configure AWS CLI
aws configure

# Enter:
# - AWS Access Key ID
# - AWS Secret Access Key
# - Default region: us-east-1 (or your preferred region)
# - Default output format: json
```

### Step 2: Deploy Infrastructure

We'll create Terraform/CDK files in the next phase to automate this. For now, here's what needs to be set up:

**Next Steps** (We'll create these files together):
1. Create VPC with public/private subnets
2. Set up RDS PostgreSQL instance
3. Create ECS Cluster and Task Definitions
4. Configure Application Load Balancer
5. Set up ECR repositories
6. Configure Route53 DNS
7. Set up SSL certificate

Would you like me to create the infrastructure-as-code files now, or would you prefer to test locally first?

---

## Troubleshooting

### Port Already in Use

```bash
# Kill processes on ports 3000, 3001, 3002, or 5432
lsof -ti:3000 | xargs kill -9
lsof -ti:3001 | xargs kill -9
lsof -ti:3002 | xargs kill -9
lsof -ti:5432 | xargs kill -9
```

### Docker Issues

```bash
# Rebuild containers
npm run dev:build

# Clean everything and start fresh
docker-compose down -v
docker system prune -a
npm run dev:build
```

### reCAPTCHA Errors

- Make sure you added `localhost` to allowed domains in reCAPTCHA console
- Verify keys are correct in `.env` file
- For testing, scores might be low on localhost - this is normal

### Database Connection Failed

```bash
# Check if PostgreSQL is running
docker-compose ps

# Restart PostgreSQL
docker-compose restart postgres
```

### Can't Access Admin Panel

- Make sure `ADMIN_SECRET` in `.env` matches what you're entering
- Check browser console for errors
- Verify admin-api is running: `docker-compose logs admin-api`

---

## Project Structure

```
pollofthemonth/
├── services/
│   ├── poll-api/          # Poll voting backend
│   ├── admin-api/         # Admin management backend
│   └── frontend/          # React frontend
├── infrastructure/        # AWS infrastructure code (coming next)
├── .github/workflows/     # CI/CD pipelines (coming next)
├── docker-compose.yml     # Local development setup
├── package.json           # Root scripts
└── README.md              # Project overview
```

---

## Next Steps

1. ✅ Test locally - Create and vote on polls
2. ⬜ Push to GitHub
3. ⬜ Set up AWS infrastructure
4. ⬜ Configure CI/CD pipeline
5. ⬜ Deploy to production
6. ⬜ Point pollofthemonth.com DNS to AWS

---

## Need Help?

- Check logs: `docker-compose logs -f`
- Restart services: `npm run dev:down && npm run dev`
- Fresh start: `npm run dev:clean && npm run dev:build`

Happy polling! 📊
