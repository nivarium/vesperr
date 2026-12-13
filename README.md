# VESPER

VESPER is a multi-tenant website customer communication platform combining live chat, AI assistance and workflow automation.

## Monorepo

- `apps/web`: Next.js web application
- `apps/api`: NestJS API (Fastify adapter)
- MySQL 8.4: primary relational datastore
- Redis: cache, rate limits and realtime coordination

## Requirements

- Node.js 22+
- pnpm 10+
- Docker with Compose

## Local development

1. Copy `.env.example` to `.env`.
2. Start infrastructure: `docker compose up -d`.
3. Install dependencies: `pnpm install`.
4. Start apps: `pnpm dev`.

The repository is being built incrementally. The initial commit establishes the workspace and service foundations; it is not a production-ready release. Do not use the example credentials outside local development.

## Product boundaries

VESPER's customer-facing channel is website chat. Third-party social messaging inboxes are out of scope. Tenant isolation, server-side entitlements and audited administrative access are core requirements.

## API database commands

Run these from the repository root:

- `pnpm --filter @vesper/api db:generate` — generate a migration from the Drizzle schema.
- `pnpm --filter @vesper/api db:migrate` — apply committed migrations.
- `pnpm --filter @vesper/api db:studio` — open Drizzle Studio.

The initial migration creates identity, credential, session, business and membership tables. Login is invitation/onboarding oriented: there is deliberately no public self-service account registration endpoint.

## Authentication API

- `POST /api/v1/auth/login` — validates credentials and issues a seven-day HttpOnly session cookie.
- `GET /api/v1/auth/session` — returns the current session identity.
- `POST /api/v1/auth/logout` — revokes the current session and clears its cookie.

Passwords are verified with Argon2id-compatible Argon2 hashes. Session tokens are random opaque values; only SHA-256 token hashes are stored in MySQL. Business routes should use `BusinessAuthGuard`; admin sessions will use a separate session type and guard.
