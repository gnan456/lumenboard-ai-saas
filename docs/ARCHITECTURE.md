# Architecture

## 1. System Architecture

Lumenboard is a SaaS monorepo split into a Next.js web app, Fastify API, Prisma database package, and shared validation package. The browser never talks to the database or OpenAI directly. Every protected API request carries a JWT that scopes the caller to one organization.

## 2. Folder Structure

The repo uses npm workspaces:

- `apps/web`: responsive dashboard UI and auth flow.
- `apps/api`: REST API, realtime gateway, auth, and AI orchestration.
- `packages/db`: Prisma client, schema, migrations, seed data.
- `packages/shared`: DTO validation and shared API types.

## 3. Database Schema

PostgreSQL stores organizations, users, memberships, projects, documents, chat sessions, messages, and audit events. Every business object is reachable through `organizationId` so route handlers can enforce tenant boundaries.

## 4. Backend Setup

Fastify provides low-overhead route handling, schema-safe errors, CORS, Helmet, and rate limiting. Route modules stay separated by domain.

## 5. Authentication Setup

Passwords use Argon2id. JWTs include `sub`, `organizationId`, and `role`. The auth middleware rechecks membership on every protected request so removed users lose access even before token expiry.

## 6. Frontend Setup

Next.js App Router renders the login and dashboard pages. Client components handle local auth state, realtime sockets, and forms. CSS is intentionally framework-light for portability.

## 7. API Development

The `/v1` API surface is versioned from day one. Handlers use Zod schemas from `@lumenboard/shared` and return consistent `{ data, requestId }` envelopes.

## 8. AI Integration

The API builds project context from recent documents and calls OpenAI through the Responses API. `OPENAI_MODEL` is configurable so production teams can pin an approved model.

## 9. Real-Time Features

Socket.IO authenticates the connection with the same JWT. Each organization joins an isolated room, and audit events are published only to that room.

## 10. Testing

Vitest validates shared schemas, JWT helpers, and frontend configuration. CI also runs type checks and production builds.

## 11. Dockerization

Docker Compose runs Postgres, API, and web containers. The app containers are workspace-aware and reuse the same root dependency graph.

## 12. Deployment

Deploy the API and frontend independently, connect both to managed PostgreSQL, and run `npm run db:deploy` before releasing traffic.

## 13. Final Optimization

Implemented hardening includes HTTP-only cookies, API metrics, and an AI queue abstraction. Recommended next hardening includes edge rate limits, managed secrets, OpenTelemetry traces, Redis-backed AI workers for large workspaces, and database read replicas once analytics traffic grows.
