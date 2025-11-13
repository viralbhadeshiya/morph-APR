.PHONY: help build up down restart logs clean migrate db-shell cron-daily cron-sync ps test test-integration

# Default target
help:
	@echo "APR Service - Docker Commands"
	@echo ""
	@echo "Services:"
	@echo "  make build        - Build Docker images"
	@echo "  make up           - Start all services"
	@echo "  make down         - Stop all services"
	@echo "  make restart      - Restart all services"
	@echo "  make logs         - View logs from all services"
	@echo "  make ps           - Show running containers"
	@echo ""
	@echo "Database:"
	@echo "  make migrate      - Run database migrations"
	@echo "  make db-shell     - Open PostgreSQL shell"
	@echo ""
	@echo "Testing:"
	@echo "  make test              - Run backend Jest tests"
	@echo "  make test-integration  - Run integration test (full flow)"
	@echo ""
	@echo "Cron Jobs:"
	@echo "  make cron-daily   - Test daily reimbursement process"
	@echo "  make cron-sync    - Test position sync"
	@echo ""
	@echo "Maintenance:"
	@echo "  make clean        - Remove all containers and volumes"

# Service management
build:
	@echo "Building Docker images..."
	docker-compose build

up:
	@echo "Starting services..."
	docker-compose up -d
	@echo ""
	@echo "Services started!"
	@echo "Backend: http://localhost:3000"
	@echo "Frontend: http://localhost:8080"

down:
	docker-compose down

restart:
	docker-compose restart

logs:
	docker-compose logs -f

ps:
	docker-compose ps

# Database operations
migrate:
	@echo "Running database migrations..."
	docker-compose exec backend npm run db:migrate

db-shell:
	docker-compose exec postgres psql -U apr_user -d apr_service

# Testing
test:
	@echo "Running backend Jest tests..."
	@cd backend && npm test

test-integration:
	@echo "Running integration test (full flow)..."
	@cd backend && npm run test:integration:dev

# Cron testing
cron-daily:
	@echo "Testing daily reimbursement process..."
	docker-compose exec backend npm run cron:test daily

cron-sync:
	@echo "Testing position sync..."
	docker-compose exec backend npm run cron:test sync

# Maintenance
clean:
	@echo "Stopping and removing all containers and volumes..."
	docker-compose down -v
	@echo "Cleanup complete"
