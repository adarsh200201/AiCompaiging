# Run Guide - AiCompaiging

This document explains how to run the project locally and with Docker.

## 1) Prerequisites

Install these tools first:

- Node.js 20+
- npm 10+
- Docker Desktop (for Postgres and Redis, or full Docker run)
- GNU Make (optional, only if you want to use `make` shortcuts)

Check versions:

```bash
node -v
npm -v
docker --version
docker-compose --version
```

## 2) Project Structure You Will Run

Main runnable packages in this workspace:

- API: `packages/api`
- Web: `packages/web`
- Shared library: `packages/shared`

Root scripts (from `package.json`) run both apps together.

## 3) First-Time Setup

From the repository root:

```bash
npm ci
```

Create API environment file:

- Copy `packages/api/.env.example` to `packages/api/.env`
- Update secrets and provider values for your environment

Minimum values to verify in `packages/api/.env`:

- `PORT=3001`
- `CLIENT_URL=http://localhost:5173`
- `DB_HOST=localhost`
- `DB_PORT=5432`
- `DB_USER=campaign_user`
- `DB_PASSWORD=campaign_pass`
- `DB_NAME=campaign_db`
- `REDIS_URL=redis://localhost:6379`
- `JWT_SECRET=<your-secret>`
- `REFRESH_SECRET=<your-secret>`

## 4) Start Dependencies (Postgres + Redis)

Start infrastructure only:

```bash
docker-compose up -d postgres redis
```

Or using Make:

```bash
make docker-up
```

Note: `make docker-up` starts all services in `docker-compose.yml`.

## 5) Run in Local Development Mode (Recommended)

From repository root:

```bash
npm run dev
```

This starts:

- API on `http://localhost:3001`
- Web on `http://localhost:5173`

Health check:

- `http://localhost:3001/health`

## 6) Run with Docker (All Services)

From repository root:

```bash
docker-compose up -d --build
```

Open:

- Web: `http://localhost:5173`
- API health: `http://localhost:3001/health`
- Redis Commander (dev profile): `http://localhost:8081`

To include Redis Commander:

```bash
docker-compose --profile dev up -d
```

Stop containers:

```bash
docker-compose down
```

## 7) Useful Commands

From repository root:

```bash
npm run build
npm run test
npm run lint
```

API-only:

```bash
npm run test --workspace=packages/api
npm run test:unit --workspace=packages/api
npm run seed --workspace=packages/api
```

Web-only:

```bash
npm run test --workspace=packages/web
npm run build --workspace=packages/web
```

## 8) Makefile Shortcuts

If Make is installed:

```bash
make install
make dev
make test
make lint
make docker-up
make docker-down
make docker-logs
```

## 9) Troubleshooting

- Port conflict: free ports `3001`, `5173`, `5432`, `6379`.
- API cannot connect DB: ensure Postgres container is running and `.env` DB values match compose values.
- API cannot connect Redis: ensure Redis container is running and `REDIS_URL` is correct.
- CORS issues: verify `CLIENT_URL` in API `.env` matches your frontend URL.
- Fresh DB reset (destructive):

```bash
make db-reset
```

## 10) Quick Start (Minimal)

```bash
npm ci
# PowerShell (Windows)
Copy-Item packages/api/.env.example packages/api/.env
# macOS/Linux alternative: cp packages/api/.env.example packages/api/.env
# edit secrets in packages/api/.env
docker-compose up -d postgres redis
npm run dev
```

Then open `http://localhost:5173`.
