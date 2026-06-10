# rival.tasks

A small full-stack task manager. Node.js + Fastify backend, Next.js 16 frontend, PostgreSQL, JWT auth, real-time updates over SSE.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 16 (App Router), React 19, Tailwind v4, shadcn primitives | matches the repo scaffold |
| Backend | Node.js + Fastify 5 + TypeScript | small dep footprint, good DX |
| Database | PostgreSQL (Neon in production, local in dev/test) | extensions used: `pgcrypto`, `citext` |
| Auth | JWT (HS256) via `jose` + `bcryptjs` for password hashing | stateless tokens, persisted on the FE in `localStorage` |
| Validation | `zod` schemas living in `backend/src/contract/` and `frontend/lib/contract/` (mirrored) | the same schema enforces both server input and form validation |
| Realtime | Server-Sent Events (`/tasks/stream`) | one direction is all we need |
| Tests | `vitest` (backend integration + frontend component) | one runner for both workspaces |

The repo is an npm workspaces monorepo:

```
.
├── backend/      # Fastify server + migrations + integration tests
└── frontend/     # Next.js app + component tests
```

The API contract (zod schemas, enums, route paths, response shapes) lives in `backend/src/contract/` and is mirrored at `frontend/lib/contract/`. Keep them in sync when you change one.

## Setup

### 1. Install

```bash
npm install
```

### 2. Postgres

Two databases are used: a real one (Neon or local) for the app, and a separate one for tests so the suite can safely `TRUNCATE`.

**Option A — Neon (recommended for deploy):**
1. Create a free project at https://neon.tech.
2. Copy the connection string. It already includes `sslmode=require` — the `pg` driver handles that.
3. Paste it as `DATABASE_URL` in `backend/.env`.

**Option B — Local Postgres:**
```bash
brew services start postgresql@14
createdb rival
createdb rival_test
```

The local connection string is `postgres://postgres:postgres@localhost:5432/rival` (adjust user/host if needed).

### 3. Env files

```bash
cp backend/.env.example       backend/.env
cp backend/.env.test.example  backend/.env.test
cp frontend/.env.example      frontend/.env.local
```

Fill in `DATABASE_URL`, `TEST_DATABASE_URL`, and pick a `JWT_SECRET` (≥ 32 chars).

### 4. Migrations

```bash
npm --workspace backend run migrate
```

This creates `users`, `tasks`, and `task_activities` plus the indexes. Migrations live in `backend/migrations/*.sql` and are tracked in a `schema_migrations` table.

### 5. Run it

```bash
npm run dev:backend    # http://localhost:4000
npm run dev:frontend   # http://localhost:3000
```

Sign up at `/signup`. Create a few tasks. To try the admin view, promote yourself in psql:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

Then sign out and back in (the JWT carries the role, so a fresh login is needed). An "Admin" link appears in the header.

## Tests

```bash
npm run test:backend    # 4 integration tests against TEST_DATABASE_URL
npm run test:frontend   # 4 component tests via vitest + RTL
```

The backend tests hit a real Postgres and truncate between tests — never point them at production.

## API surface

| Method | Path | Body / Query | Auth |
|---|---|---|---|
| POST | `/auth/signup` | `{ email, password }` | — |
| POST | `/auth/login` | `{ email, password }` → `{ token, user }` | — |
| GET  | `/auth/me` | — | bearer |
| POST | `/tasks` | `{ title, description?, status?, priority?, dueDate? }` | bearer |
| GET  | `/tasks` | `?status=&page=&pageSize=&search=&sortBy=&sortOrder=` | bearer |
| GET  | `/tasks/:id` | — | bearer |
| PATCH | `/tasks/:id` | any subset of the create body | bearer |
| DELETE | `/tasks/:id` | — | bearer |
| GET | `/tasks/:id/activities` | — | bearer |
| GET | `/tasks/stream` | SSE | bearer |
| GET | `/admin/tasks` | same query as `/tasks` | bearer + admin |

Errors are returned as `{ error: { code, message, details? } }` with a matching HTTP status.

## Bonus features included

- Role-based access (admin role) via `users.role` + `requireAdmin` middleware + `/admin/tasks`.
- Real-time updates over SSE — task list and admin view both subscribe.
- Optimistic UI for `complete` and `delete` on the task list, with rollback on failure.
- Activity log per task (`/tasks/:id/activities`) shown on the edit page.
- Dark mode toggle in the header (powered by `next-themes`).
- CI via GitHub Actions running backend + frontend tests on push.

## Bonus features skipped (and why)

- **Docker / docker-compose** — not in scope for this submission per the brief.
- **Task attachments** — requires a blob store (S3 / R2 / Supabase storage) that isn't part of the setup. Adding it without that backing service would just be a stub. If we wire one up later, the activity log already supports a fifth action type, so attaching files would slot in cleanly.

## Layout

```
backend/
├── migrations/         001..004 SQL files
└── src/
    ├── config.ts       only place process.env is read
    ├── server.ts       Fastify bootstrap, central error handler
    ├── infra/          logger (pino), db (pg.Pool), errors, migrate runner
    ├── contract/       enums, zod schemas, API route paths, response types (mirror of frontend/lib/contract)
    ├── features/
    │   ├── auth/       routes / service / repo / jwt / middleware
    │   └── tasks/      routes / service / repo / SSE event bus
    └── shared/http/    error handler

frontend/
├── app/                routes (login, signup, tasks, tasks/new, tasks/[id]/edit, admin)
├── components/         shadcn UI primitives + theme provider + app shell
├── lib/
│   ├── api-client.ts   typed fetch wrapper
│   ├── config.ts       only place NEXT_PUBLIC_* env vars are read
│   └── contract/       mirror of backend/src/contract
└── features/
    ├── auth/           context (localStorage hydration), services, views
    └── tasks/          services, hooks (query, stream, debounce), views, common UI
```

## Engineering guidelines

This repo follows `engineering-guidelines.md`:

- **SSOT** — each workspace has exactly one `config.ts`. The API contract is intentionally duplicated between backend and frontend (a deliberate trade-off to avoid extra bundler plumbing); the two copies must be kept in sync by hand.
- **Errors** — typed `AppError` hierarchy; one Fastify error handler converts to the JSON envelope.
- **Logging** — structured pino, never `console.log`.
- **Folder structure** — `features/` + cross-feature shared dirs.
- **Naming** — kebab-case files, camelCase identifiers, PascalCase types, SCREAMING_SNAKE for constants.
- **Comments** — only where the *why* is non-obvious.
