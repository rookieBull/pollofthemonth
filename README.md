# Poll of the Month

A microservices-based polling platform hosted on AWS.

## Project Structure

```
pollofthemonth/
├── services/
│   ├── poll-api/          # Backend API for poll operations
│   ├── admin-api/         # Admin API for managing polls
│   └── frontend/          # React frontend with dark mode
├── infrastructure/        # AWS infrastructure as code (Terraform/CDK)
├── .github/workflows/     # CI/CD pipelines
└── docker-compose.yml     # Local development environment
```

## Tech Stack

- **Frontend**: React with Tailwind CSS (dark mode)
- **Backend**: Node.js/Express (poll-api, admin-api)
- **Database**: PostgreSQL on AWS RDS
- **Infrastructure**: AWS ECS Fargate, VPC, RDS, Route53
- **CI/CD**: GitHub Actions
- **Domain**: pollofthemonth.com (AWS Route53)

## Services

### 1. Poll API Service
- GET /api/polls/current - Get current month's poll
- POST /api/polls/vote - Submit a vote
- GET /api/polls/history - Get previous poll results

### 2. Admin API Service
- POST /api/admin/polls - Create new poll
- PUT /api/admin/polls/:id - Update poll
- DELETE /api/admin/polls/:id - Archive poll
- Authentication required

### 3. Frontend Service
- Modern dark mode UI
- Current poll voting interface
- Historical poll results display
- Admin console

## Getting Started

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- AWS CLI configured
- GitHub account

### Local Development

```bash
# Install dependencies for all services
npm run install:all

# Start all services with Docker Compose
docker-compose up

# Frontend: http://localhost:3000
# Poll API: http://localhost:3001
# Admin API: http://localhost:3002
```

## Deployment

Deployment is automated via GitHub Actions. Push to `main` branch triggers:
1. Build Docker images
2. Push to AWS ECR
3. Deploy to ECS Fargate
4. Update Route53 DNS

## Future Services

This architecture is designed to easily add more services:
- User authentication service
- Analytics service
- Notification service
- etc.
