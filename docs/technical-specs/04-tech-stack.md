# 4. Tech Stack

## 4.1 Runtime and Language

| Component  | Technology               | Justification                                                                               |
| ---------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| Runtime    | Bun 1.5.0                | Native TypeScript, built-in test runner, bundler, `Bun.SQL`, `Bun.s3`, `Bun.password`       |
| Language   | TypeScript (strict mode) | Type safety for the full stack; shared Zod schemas and inferred types via `packages/shared` |
| Validation | Zod                      | Schema-first validation. `z.infer<>` keeps TS types in sync with runtime validation         |

## 4.2 Backend

| Component         | Technology                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework         | Next.js 16 (App Router, Route Handlers)                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Runtime adapter   | Next.js under Bun (`bun run next start`)                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| API documentation | `next-openapi-gen` scans JSDoc on `src/app/api/v1/**/route.ts` at build time and writes repo-root `openapi.json` (committed to git, NOT under `public/`). It is served only via the access-key-gated `GET /api/v1/docs/openapi.json` route. The Scalar standalone bundle is loaded inline at `/api/v1/docs` (also access-key-gated) and points at that route. Config: `next.openapi.json`. Regenerate manually with `bun run openapi:generate` or `bun run openapi:watch` |
| ORM               | Drizzle ORM                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Database          | PostgreSQL 16                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| DB client         | `Bun.SQL` via `drizzle-orm/bun-sql`                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Caching           | Redis 8 (master-data lookups, rate limit, work-order counter)                                                                                                                                                                                                                                                                                                                                                                                                             |

## 4.3 Frontend

| Component        | Technology                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| UI Framework     | React 19 inside Next.js App Router                                                                                                                     |
| Design Pattern   | MVP (Model, View, Presenter)                                                                                                                           |
| Styling          | Tailwind CSS 4 (CSS-first config via `@import "tailwindcss"` + `@theme` in `src/app/globals.css`; no `tailwind.config.ts`)                             |
| HTTP Client      | Native `fetch` wrapped in a typed `apiClient`                                                                                                          |
| Forms            | React Hook Form + Zod resolver (schemas imported from `@terral/shared`)                                                                                |
| Drafts           | `localStorage` via `lib/local-draft.ts`. `"Simpan"` persists a draft per user; `"Kirim"` submits and clears it.                                        |
| QR rendering     | Server-side SVG from the `qrcode` package; embedded in the print HTML                                                                                  |
| Print handling   | Dedicated `/print/...` route group with `@media print` CSS and `window.print()` trigger                                                                |
| State management | Component state via `useState`. Feature-scoped state via custom presenter hooks. React Context for auth and toast. No global store library in Phase 1. |

## 4.4 Security

| Concern                 | Implementation                                                                                                                                                                                 |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication          | JWT via `jose` (RS256). Access token in an `HttpOnly; Secure; SameSite=Strict` cookie; bearer tokens remain supported for non-browser clients. Refresh token in a separate auth-scoped cookie. |
| Password hashing        | `Bun.password` with bcrypt, cost 12                                                                                                                                                            |
| Rate limiting           | Token bucket in Redis, keyed by user id (authenticated) or IP (login)                                                                                                                          |
| CORS                    | Not required in Phase 1 because UI and API share the origin. If split later, explicit whitelist in `lib/config.ts`.                                                                            |
| Content Security Policy | `src/proxy.ts` sets the policy header. Allowed sources: self + the S3 bucket host.                                                                                                             |
| Request hardening       | Body size limit, request timeout, response compression via Next.js built-ins                                                                                                                   |
| S3 access               | Presigned URLs only. Objects are private. Uploads flow through the backend.                                                                                                                    |

## 4.5 Testing and CI

| Component          | Technology                                                                                      |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| Unit / Integration | Bun built-in test runner (`bun:test`). Backend tests required; frontend tests optional.         |
| Test approach      | Arrange-Act-Assert. One `it` per error condition. Mock at the deepest dependency (`db/client`). |
| Linting            | bun lint                                                                                        |
| Formatting         | bun fmt                                                                                         |
| Pre-commit         | husky running `bun fmt` and `bun lint` on staged files                                          |
| CI                 | GitHub Actions: lint, type check, test, build on every PR and on push to `main`, `test`, `dev`  |

## 4.6 Deployment

| Component          | Technology                                                                                                                        |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Containerization   | Docker + Docker Compose. Two compose files: one for the app machine, one for the DB machine.                                      |
| Image registry     | GitHub Container Registry (`ghcr.io/pt-perkasa-pilar-utama/terral`)                                                               |
| Image optimization | docker-slim in the deploy workflow                                                                                                |
| Frontend serving   | Next.js server serves both the React UI and the API. Nginx on the host terminates TLS and reverse-proxies.                        |
| Environments       | Dev (`dev` branch), Test (`test` branch), Prod (GitHub Release). Deploy policy in [../DEPLOYMENT_PLAN.md](../DEPLOYMENT_PLAN.md). |

## 4.7 Storage

| Component    | Technology                                                                                                                               |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| File storage | AWS S3 via `Bun.s3`. One shared bucket; environments separated by key prefix (`dev/`, `test/`, `prod/`). Prefix from `S3_BUCKET_PREFIX`. |
| Access       | Objects are private. Upload through backend. Download via presigned GET (5 minute TTL).                                                  |
| Retention    | No lifecycle policy in Phase 1.                                                                                                          |

## 4.8 What Terral Deliberately Does Not Use

| Tool                    | Reason                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| Node.js                 | This is a Bun project.                                                                       |
| npm / yarn / pnpm       | Use `bun install`. Lockfile: `bun.lock`.                                                     |
| Jest / Vitest           | Use `bun:test`.                                                                              |
| Axios                   | Use native `fetch` wrapped in `apiClient`.                                                   |
| Redux / Zustand / Jotai | State is component-local, feature-scoped via presenter hooks, or in a focused React Context. |
| Prisma / Sequelize      | Drizzle is mandated.                                                                         |
| dotenv                  | Bun auto-loads `.env`.                                                                       |
| Hono, Fastify, Express  | The API is part of the Next.js App Router.                                                   |

## 4.9 Version Pinning

All dependencies in `package.json` are pinned to exact versions. No `^` or `~`. Dependabot PRs are reviewed by the Tech Lead.
