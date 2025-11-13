# APR Service - Interest Accounting & Monitoring Dashboard

A comprehensive service for monitoring and managing APR caps on Morpho lending markets with automated reimbursements.

## 🎯 Overview

This project provides:
- **Backend Service**: Queries Morpho API on Polygon, calculates daily reimbursements for borrowers when interest exceeds caps
- **Monitoring Dashboard**: Real-time metrics and alerts for APR management
- **Database**: PostgreSQL storage for loan positions, interest history, and reimbursements
- **Tests**: Comprehensive test suite for backend logic verification

## 🏗 Architecture

```
apr_service/
├── backend/          # Node.js/TypeScript service
│   ├── src/
│   │   ├── services/    # Morpho integration, calculations
│   │   ├── models/      # Database models
│   │   ├── controllers/ # API endpoints
│   │   ├── cron/        # Scheduled jobs
│   │   └── utils/       # Helpers
│   └── tests/
└── frontend/         # React dashboard
    └── src/
        ├── components/  # UI components
        ├── pages/       # Dashboard pages
        └── api/         # API client
```

## 📋 Monitored Morpho Markets (Polygon)

1. **compWETH/USDC** (~3.44% APR) - `0xd1485762dd5256b99530b6b07ab9d20c8d31b605dd5f27ad0c6dec2a18179ac6`
2. **wstETH/WETH** (~1.78% APR) - `0xb8ae474af3b91c8143303723618b31683b52e9c86566aa54c06f0bc27906bcae`
3. **Test Market** (~4.08% APR) - `0xb609b3e6ec3633a29fd3c48886d5f7d23d44b98bccb709f98194862f2e730e5f`

## 🚀 Quick Start

### Docker Setup (Recommended)

**Prerequisites:**
- Docker 20.10+
- Docker Compose 2.0+

**Setup:**

1. **Configure environment (Recommended):**
```bash
cp env.docker.example .env
# Edit .env with your configuration
```

2. **Start services:**
```bash
make build    # Build Docker images
make up       # Start all services
make migrate  # Run database migrations
```

3. **Access the application:**
- **Frontend**: http://localhost:8080
- **Backend API**: http://localhost:3000/api

Run `make help` to see all available commands.

### Option 2: Manual Setup

**Prerequisites:**
- Node.js >= 18.0.0
- PostgreSQL >= 14
- npm >= 9.0.0

**Installation:**

1. Clone and install dependencies:
```bash
npm run install:all
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up the database:
```bash
# Create PostgreSQL database
createdb apr_service

# Run migrations
npm run db:migrate

# (Optional) Seed with test data
npm run db:seed
```

**Running the Application:**

**Development Mode:**
```bash
# Terminal 1 - Backend
npm run dev:backend

# Terminal 2 - Frontend
npm run dev:frontend
```

**Production Mode:**
```bash
npm run build:backend
npm run build:frontend
cd backend && npm start
```

## 🧪 Testing

The project includes **50 tests** across 3 test suites verifying core logic (interest accrual, APR caps, reimbursements). See [TESTING.md](TESTING.md) for comprehensive details.

**Run Tests:**
```bash
make test              # Backend Jest tests
make test-integration  # Integration test - Full flow
```

**Cron Job Testing:**

Test scheduled tasks manually:

```bash
# Test daily reimbursement process
make cron-daily

# Test position sync from Morpho API
make cron-sync
```

**Test Results:**
- ✅ Jest tests passing (calculations accurate)
- ✅ Integration tests passing (reimbursements handled)
- ✅ **100% pass rate** (50/50 tests)

## 📊 Dashboard Features

- **Active Borrowers**: Count of borrowers under/above APR caps
- **Daily Reimbursements**: Total amount reimbursed in USD
- **Market Breakdown**: Per-market statistics and health
- **Alerts**: 
  - Reimbursements exceeding threshold
  - Markets with floating rate > 2× cap
  - Anomaly detection

## 🔧 API Endpoints

### GET `/api/metrics/overview`
Returns overall service metrics

### GET `/api/metrics/markets`
Returns per-market breakdown

### GET `/api/borrowers`
Lists all active borrowers

### GET `/api/reimbursements`
Lists reimbursement history with filters

### GET `/api/alerts`
Returns active alerts and warnings

## 📚 Core Logic

### Interest Calculation
```typescript
// Daily interest accrued
dailyInterest = principal × (currentAPR / 365)

// Capped interest (what should be charged)
cappedInterest = principal × (capAPR / 365)

// Reimbursement amount
reimbursement = dailyInterest - cappedInterest
```

### Reimbursement Trigger
- Runs daily via cron job
- Calculates excess interest for each borrower
- Triggers on-chain reimbursement or ledger entry
- Stores transaction in database

## 📈 Monitoring & Alerts

The service monitors:
- APR fluctuations across markets
- Total reimbursement amounts
- System health and errors
- Contract interaction success rates

## 🛠 Technology Stack

**Backend:**
- Node.js + TypeScript
- Express.js
- PostgreSQL with node-postgres
- ethers.js for blockchain interaction
- node-cron for scheduled jobs

**Frontend:**
- React + TypeScript
- Vite
- Recharts for visualizations
- TailwindCSS for styling
- React Query for data fetching

**Testing:**
- Jest for unit tests
- Supertest for API tests

## 🛠 Available Commands

```bash
# Service Management
make build        # Build Docker images
make up           # Start all services
make down         # Stop all services
make restart      # Restart all services
make logs         # View logs from all services
make ps           # Show running containers

# Database
make migrate      # Run database migrations
make db-shell     # Open PostgreSQL shell

# Cron Jobs (Testing)
make cron-daily   # Test daily reimbursement process
make cron-sync    # Test position sync

# Maintenance
make clean        # Remove all containers and volumes
make help         # Show all commands
```

## 📝 License

MIT

## 👤 Author - Viral Bhadeshiya

Created for Morpho APR Service


