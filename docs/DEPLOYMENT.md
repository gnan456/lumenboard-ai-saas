# Deployment Guide

## Local Setup

1. Install Node.js 22 and Docker.
2. Copy `.env.example` to `.env`.
3. Run `npm install`.
4. Run `npm run db:generate`.
5. Start Postgres with `docker compose up -d postgres`.
6. Run `npm run db:deploy`.
7. Run `npm run dev --workspace @lumenboard/api`.
8. Run `npm run dev --workspace @lumenboard/web`.

## Production Deployment Steps

1. Provision PostgreSQL with automated backups and connection pooling.
2. Set `DATABASE_URL`, `JWT_SECRET`, `WEB_ORIGIN`, `OPENAI_API_KEY`, and `OPENAI_MODEL` in the API environment.
3. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` in the web environment.
4. Build the API container from `apps/api/Dockerfile`.
5. Build the web container from `apps/web/Dockerfile`.
6. Run `npm run db:deploy` against production before starting the new API release.
7. Deploy API health checks against `/health`.
8. Deploy the web app and verify login, project creation, document creation, AI chat, and realtime activity.
9. Run `npm run test:e2e` against a preview environment before promoting to production.

## CI/CD Configuration

GitHub Actions in `.github/workflows/ci.yml` installs dependencies, generates Prisma, applies migrations to a Postgres service, type-checks, tests, and builds the app.

## Environment Variables

Use `.env.example` as the source of truth. Never commit `.env`.
