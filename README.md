# rival.tasks

A small full-stack task manager. Node.js + Fastify backend, Next.js 16 frontend, PostgreSQL, JWT auth, real-time updates over SSE.

## Demo credentials

The live demo has two seeded accounts so you can see both sides of the app without signing up.

| Role | Email | Password | What they see |
|---|---|---|---|
| Normal user | `demo@rival.app` | `demo1234` | Only their own tasks. Standard CRUD + filter / search / sort / pagination, real-time updates, optimistic complete & delete, per-task activity log. |
| Admin | `admin@rival.app` | `admin1234` | Same as above, plus an **Admin** link in the header that opens a read-only feed of every user's tasks (with the owner's email next to each one). Useful for support / moderation. |

Both accounts come pre-seeded with seven meaningful tasks each — a mix of statuses, priorities, and due dates (some overdue, some upcoming, some without a date).

### Admin vs normal user — the actual difference

- Both go through the same `/auth/signup` and `/auth/login` flow.
- The role lives on `users.role` (`'user'` or `'admin'`) and is baked into the JWT at login time.
- Every task endpoint scopes by `user_id` from the token, so a normal user literally cannot read or modify another user's task — they get a 404, not a 403, so the existence of the resource isn't even leaked.
- The `/admin/tasks` route is gated by a separate `requireAdmin` preHandler that checks the JWT's role claim and 403s otherwise.
- An admin who edits / completes / deletes their *own* tasks still only sees their own row in the regular task list; the admin view is a read-only listing across users.

To promote an existing user to admin in psql:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

They'll need to sign out and back in for the new role to take effect (JWT is reissued at login).

## Stack

| Layer | Choice |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, Tailwind v4, shadcn primitives |
| Backend | Node.js + Fastify 5 + TypeScript |
| Database | PostgreSQL (Neon in production, local in dev/test) — uses `pgcrypto`, `citext` |
| Auth | JWT (HS256) via `jose` + `bcryptjs`, persisted on the FE in `localStorage` |
| Validation | `zod` schemas mirrored at `backend/src/contract/` and `frontend/lib/contract/` |
| Realtime | Server-Sent Events (`/tasks/stream`) |
| Tests | `vitest` (backend integration + frontend component) |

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

Sign up at `/signup`, or log in with the demo credentials above.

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

## Bonus features skipped

- Docker / docker-compose
- Task attachments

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
├── app/                routes (login, signup, tasks, tasks/[id]/edit, admin)
├── components/         shadcn UI primitives + theme provider + app shell + brand mark
├── lib/
│   ├── api-client.ts   typed fetch wrapper
│   ├── config.ts       only place NEXT_PUBLIC_* env vars are read
│   └── contract/       mirror of backend/src/contract
└── features/
    ├── auth/           context (localStorage hydration), services, views
    └── tasks/          services, hooks (query, stream, debounce), views, common UI
```
