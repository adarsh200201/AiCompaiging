.PHONY: install dev build test lint clean docker-up docker-down docker-logs

# Install all dependencies
install:
	npm ci

# Start development servers
dev:
	npm run dev

# Build all packages
build:
	npm run build

# Run all tests
test:
	npm run test

# Run only unit tests
test-unit:
	npm run test:unit --workspace=packages/api

# Run linting
lint:
	npm run lint

# Clean build artifacts and node_modules
clean:
	npm run clean

# Docker operations
docker-up:
	docker-compose up -d

docker-up-dev:
	docker-compose --profile dev up -d

docker-down:
	docker-compose down

docker-down-volumes:
	docker-compose down -v

docker-logs:
	docker-compose logs -f

docker-rebuild:
	docker-compose down && docker-compose up -d --build

# Database operations
db-migrate:
	npm run migration:run --workspace=packages/api

db-seed:
	npm run seed --workspace=packages/api

db-reset:
	docker-compose exec postgres psql -U campaign_user -d campaign_db -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
	npm run migration:run --workspace=packages/api

# Show help
help:
	@echo "Available commands:"
	@echo "  make install         - Install all dependencies"
	@echo "  make dev             - Start development servers"
	@echo "  make build           - Build all packages"
	@echo "  make test            - Run all tests"
	@echo "  make lint            - Run linting"
	@echo "  make clean           - Clean build artifacts"
	@echo "  make docker-up       - Start Docker services"
	@echo "  make docker-down     - Stop Docker services"
	@echo "  make docker-logs     - Follow Docker logs"
	@echo "  make db-migrate      - Run database migrations"
	@echo "  make db-seed         - Seed the database"
