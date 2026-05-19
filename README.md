# Lumenboard

Lumenboard is a production-ready SaaS starter for an AI-powered team knowledge dashboard. It includes a responsive Next.js frontend, Fastify backend, Prisma/PostgreSQL schema, JWT authentication, OpenAI Responses API integration, realtime activity with Socket.IO, Docker, CI, and tests.

## 1. System Architecture

- `apps/web`: Next.js dashboard UI, auth screens, API client, realtime updates.
- `apps/api`: Fastify REST API, JWT auth, project/document/chat routes, Socket.IO gateway.
- `packages/db`: Prisma schema, database client, seed data.
- `packages/shared`: shared Zod schemas, DTOs, constants.
- PostgreSQL stores tenants, users, projects, documents, chat sessions, messages, and audit events.
- OpenAI integration lives behind the backend so API keys never reach the browser.

## 2. Folder Structure

```text
apps/
  api/
    src/
      modules/
      plugins/
      server.ts
  web/
    app/
    components/
    lib/
packages/
  db/
    prisma/schema.prisma
  shared/
```

## 3. Database Schema

The full Prisma schema is in `packages/db/prisma/schema.prisma`. It models organizations, memberships, users, projects, documents, AI chat sessions, messages, and audit events with tenant-safe foreign keys.

## 4. Backend Setup

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:migrate
npm run dev --workspace @lumenboard/api
```

## 5. Authentication Setup

Auth uses email/password with Argon2id hashing and signed JWT access tokens. Protected routes require `Authorization: Bearer <token>`. The frontend stores the token in local storage for this starter; production teams can move it to an HTTP-only cookie behind the same API contract.

## 6. Frontend Setup

```bash
npm run dev --workspace @lumenboard/web
```

Open `http://localhost:3000`.

## 7. API Development

Routes are mounted under `/v1`:

- `POST /v1/auth/register`
- `POST /v1/auth/login`
- `GET /v1/me`
- `GET|POST /v1/projects`
- `GET /v1/projects/:id`
- `POST /v1/projects/:id/documents`
- `POST /v1/ai/chat`
- `GET /v1/activity`

## 8. AI Integration

`apps/api/src/modules/ai/ai.service.ts` uses the official OpenAI JavaScript SDK and Responses API. Set `OPENAI_API_KEY` and optionally `OPENAI_MODEL`.

## 9. Real-Time Features

Socket.IO authenticates with the same JWT. Clients join organization rooms and receive `activity:new` events when projects, documents, and AI messages are created.

## 10. Testing

```bash
npm test
```

Vitest covers auth token generation, schema validation, and route behavior.
Playwright covers the primary browser workflow with `npm run test:e2e`.

## 11. Dockerization

```bash
cp .env.example .env
docker compose up --build
```

Then run migrations:

```bash
docker compose exec api npm run db:deploy
```

## 12. Deployment

Deploy PostgreSQL on Neon, Supabase, RDS, or Cloud SQL. Deploy `apps/api` to Render/Fly/Railway/ECS and `apps/web` to Vercel/Netlify/Cloudflare. Set every variable from `.env.example`, point `WEB_ORIGIN` at the frontend domain, and set `NEXT_PUBLIC_API_URL` plus `NEXT_PUBLIC_WS_URL` to the API domain.

## 13. Final Optimization

Before production launch:

- Rotate `JWT_SECRET` using a managed secret store.
- Enable database backups and connection pooling.
- Add rate limiting at the edge.
- Keep auth cookies on a shared parent domain in production and set strict CORS origins per environment.
- Replace the in-process AI queue with a Redis-backed worker when AI volume grows beyond a single API instance.
- Add observability with OpenTelemetry and structured log drains.
