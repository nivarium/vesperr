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

The committed migrations create identity, application, business, membership and admin-access tables. Login is invitation/onboarding oriented: there is deliberately no public self-service account registration endpoint.

## Authentication API

- `POST /api/v1/auth/login` — validates credentials and issues a seven-day HttpOnly session cookie.
- `GET /api/v1/auth/session` — returns the current session identity.
- `POST /api/v1/auth/logout` — revokes the current session and clears its cookie.
- `POST /api/v1/admin/auth/login` — issues a separate eight-hour admin session only to users assigned an admin role.
- `POST /api/v1/admin/auth/logout` — revokes the admin session and clears its cookie.
- `GET /api/v1/admin/applications` and `GET /api/v1/admin/applications/:id` — admin-only application review.
- `PATCH /api/v1/admin/applications/:id/decision` — admin-only approve, reject or request-information action.
- `POST /api/v1/applications/complete` — consumes an approved, single-use account-creation token and creates the user, business and owner membership.
- `/create-account` — frontend screen for entering the one-time token and setting a password.

The admin role migration seeds the built-in role definitions. It does not create a default administrator or password. After migrations, provision the first administrator from a trusted operator shell with `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD` (16–128 characters), and `DATABASE_URL` set, then run `pnpm --filter @vesper/api admin:bootstrap`. The script refuses to overwrite an existing user and grants only the initial `super_admin` role. Never expose this script through an HTTP endpoint. Approval currently returns the one-time token to the authorized admin response for controlled manual delivery. Automated email delivery is not configured yet.

Passwords are verified with Argon2id-compatible Argon2 hashes. Session tokens are random opaque values; only SHA-256 token hashes are stored in MySQL. Business routes should use `BusinessAuthGuard`; admin sessions will use a separate session type and guard.


### Public widget rate limiting

Public widget create, reply, and message-history endpoints use database-backed fixed-window rate limits shared across API instances. Client IPs are HMACed before being included in rate-limit keys; raw IP addresses are not written to the rate-limit table. Set `RATE_LIMIT_HASH_SECRET` to a stable, high-entropy secret in production (if omitted, the API derives the HMAC key from `DATABASE_URL`).

When the API is behind a reverse proxy, set `TRUSTED_PROXY_IPS` to a comma-separated list of trusted proxy IP addresses or CIDRs so Fastify can resolve the actual client IP. Do not trust arbitrary forwarded headers or configure untrusted proxy ranges.
