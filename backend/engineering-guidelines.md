# Engineering Guidelines

**Read this in full before writing any code in this repo. Every session. No exceptions.**

This is a list of strict rules. Follow them all. If a user request conflicts with one of them, stop and flag the conflict — do not silently break the rule.

---

## 1. Single Source of Truth (SSOT)

- Every constant, type, config value, route path, error message, and validation schema is defined in exactly **one** place and imported everywhere it is used.
- Never re-declare the same magic string, number, or enum in a second file.
- Before defining a new constant or type, search the repo for an existing one.
- All env var reads happen inside `config.ts` (one per workspace). Other files import from `config.ts`, never from `process.env` directly.
- Feature flags live in `config.ts`, not as scattered hardcoded booleans.

## 2. DRY (Don't Repeat Yourself)

- 1st occurrence of a piece of logic: inline it.
- 2nd occurrence: note the duplication, leave it.
- 3rd occurrence: extract it to a function or module. No exceptions.
- Do not pre-abstract on the first occurrence. Do not ignore the third.

## 3. Genericness — Adapter / Provider Pattern

Anything that has multiple interchangeable variants (ATS sources, job board scrapers, LLM clients, notification channels, …) MUST use an adapter pattern.

- Each variant lives in its own file under `src/adapters/<domain>/`.
- A shared `types.ts` defines the interface.
- A shared `index.ts` exports a registry (`{ name → adapter }`).
- Adding variant N+1 requires editing exactly two files: the new adapter file + the registry. Nothing else.
- Business logic looks up adapters from the registry by name. Never `import { greenhouse } from "..."` directly in domain code.
- If a new variant doesn't fit the interface cleanly, the interface is wrong — fix the interface, not the variant.

## 4. Folder Structure
We use features & shared folder structure

```
root/
├── src/
│   ├── app/                       # Next's native app folder
│   ├── features/
│   │   └── feature-name/
│   │       ├── components/
│   │       │   ├── common/        # components shared within this feature
│   │       │   ├── views/              
│   │       │   └── entry/         # Entry point files 
│   │       ├── services/          # apis and other services
│   │       ├── contexts/          # context providers
│   │       ├── hooks/ 
│   │       ├── utils/ 
│   │       ├── constants/ 
│   │       └── types/
│   ├── shared/
│   │   ├── components/
│   │   ├── constants/
│   │   ├── hooks/
│   │   ├── contexts/
│   │   └── utils/
```

## 5. Naming

- Files and directories: `kebab-case` (`ats-collector.ts`, `job-collector/`)
- Variables and functions: `camelCase` (`fetchJobs`, `lastSeenAt`)
- Types, interfaces, classes: `PascalCase` (`AtsAdapter`, `Job`)
- Constants: `SCREAMING_SNAKE_CASE` (`GREENHOUSE_API_BASE`)
- Env vars: `SCREAMING_SNAKE_CASE` (`MONGO_URI`)
- Booleans: `is*`, `has*`, `should*` (`isRemote`, `hasMore`, `shouldRetry`)
- Banned name patterns standing alone: `data`, `info`, `result`, `temp`, `handler`, `util`, `helper`, `manager`, `processor`. Use a specific noun.

## 6. Configuration

- One `config.ts` per workspace. It reads env vars, validates them, exports a typed `config` object.
- Nothing else in the codebase reads `process.env` directly.
- `.env.example` is checked in with placeholders. Real `.env` is gitignored.
- No secrets in source code. Ever.

## 7. Error Handling

- Throw typed errors. Subclass a base `AppError` with a `code` field.
- Never throw raw strings or untyped objects.
- Every `try/catch` must either re-throw, return a typed error result, or log and explicitly recover. Silencing an exception is a defect.
- Every worker entry point and HTTP route has exactly one top-level error handler that logs structured context and decides retry vs fail.
- `catch (e) {}` is banned. If you intentionally swallow, write a one-line comment explaining why.

## 8. Logging

- Use a logger, not `console.log`. One logger per workspace, configured in `infra/logger.ts`.
- Logs are structured (JSON-serializable objects), not interpolated strings.
  - Good: `logger.info({ event: "job.ingested", jobId, atsName })`
  - Bad: `logger.info("Ingested job " + jobId)`
- Levels: `debug`, `info`, `warn`, `error`. Use them deliberately.
- No `console.log` in committed code.

## 9. Comments

- Default to **no comments**. Self-documenting code beats comments.
- Write a comment only when the *why* is non-obvious — a hidden constraint, a subtle invariant, a workaround for a specific bug.
- Never write a comment that restates what the code does. If a reader can see it from the code, the comment is noise.
- No multi-line comment blocks. No three-liner docstrings on trivial functions. No `// removed this` ghosts. No `// TODO: nothing` placeholders.
- Banned patterns:
  - Block comments explaining a single line
  - Comments above every function describing its parameters when types already do
  - "Helpful" comments added by AI tools because the file felt empty
- If you find yourself needing many comments to explain a section, rename variables or extract a function instead.

## 10. Memory & Long-Running Processes

This codebase has heavy background workers (ATS pollers, scrapers, headless Chrome). Memory leaks are real.

- After writing or modifying any long-running worker, verify the heap is stable over a representative run before declaring the work done. Do not ship a worker without this check.
- Every worker logs `process.memoryUsage()` at startup and at a periodic interval (every N iterations or every 1 hour, whichever comes first).
- Caches must have a max size, a TTL, or both. No unbounded `Map`/`Set` at module scope.
- Queues must have a backpressure limit. No infinite-growth in-memory arrays of pending work.
- Event listeners added per request/iteration must be explicitly removed. No `emitter.on(...)` inside a loop without a matching `off`.
- Closures that capture large objects (e.g., full job payloads) must be released — null them out, or scope them so they go out of scope quickly.
- When a leak is suspected: run under `node --inspect`, capture heap snapshots before/after a representative workload, diff them. Don't guess.
- Banned patterns:
  - Module-level `const cache = new Map()` with no eviction.
  - `setInterval` handles that are never cleared.
  - Async iterators that buffer all results before yielding (use streaming).

## 11. Dependencies

- Prefer the standard library and built-ins.
- Adding a dependency must be justified — what does it do, what alternatives were considered.
- Lock versions. No floating `^` for behavior-critical packages.
- No dependencies under 1k weekly downloads.
- No dependencies unmaintained for more than 2 years.
- No mega-libraries when a small one will do (lodash → native; moment → date-fns or native; axios → native fetch).

---

*Updates require team alignment. Don't unilaterally relax a rule — propose, discuss, then change.*
