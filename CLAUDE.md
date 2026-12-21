# AI Agent Instructions: Terral

> **CRITICAL:** These rules are non-negotiable. Context compaction does not exempt you. Re-read this file if context was truncated. Run `bun run type-check && bun run lint && bun run fmt && bun run test && bun run build` (or `bun run complete-check`) before marking any task complete.

> **Source of truth:** `docs/business/` (product, user stories, acceptance criteria). `docs/technical-specs/_index.md` (architecture, data model). `docs/api-specs/_index.md` (endpoints). `docs/TASK_BREAKDOWN.md` (pre-assigned sprint cards). `docs/CODING_STANDARD.md` (rules). `docs/GLOSSARY.md` (Bahasa Indonesia to English terms).

## Project Overview

**Terral** is a Next.js monolith for managing Surat Perintah Kerja (SPK) at PT Bangun Djaya Sentosa. API lives inside Next.js Route Handlers. Backend modules live under `src/modules/` for per-folder service boundaries.

| Layer    | Tech                                                             |
| -------- | ---------------------------------------------------------------- |
| Runtime  | Bun                                                              |
| Language | TypeScript (strict)                                              |
| Backend  | Next.js (App Router) + Drizzle ORM + PostgreSQL + Redis + AWS S3 |
| Frontend | React 19 inside Next.js + Tailwind CSS 4 (MVP pattern)           |

**Repository layout (flat, no `apps/`):**

```
terral/
  src/
    app/                     # Next.js App Router (UI + /api/v1)
    modules/                 # backend modules (module root + one folder per endpoint)
    features/                # frontend features (MVP pattern)
    components/ hooks/ lib/ middleware/ db/
    proxy.ts                 # global proxy (Next 16), formerly middleware.ts
  packages/shared/           # Zod schemas + z.infer<> types (@terral/shared)
  deploy/ scripts/ docs/ public/  # deploy includes per-env hosted compose + env examples
  docker-compose.yml               # local developer Postgres + Redis
  .claude/skills/ .github/
  next.config.ts tailwind.config.ts drizzle.config.ts
```

**Services (per-folder boundaries, one Next.js app):**

1. `auth` | 2. `work-orders` | 3. `audit` | 4. `storage` | 5. `documents` | 6. `master-data` | 7. `health`

**Roles:** `fieldman_1`, `fieldman_2`, `super_admin`. All land on `/work-orders/ongoing` after login.

**Domains:**

- Dev: `https://dev.terral.devoutsys.com`
- Test: `https://test.terral.devoutsys.com`
- Prod: TBD

**State machines:**

- Work order: `ongoing -> ready_to_process -> done`. `display_number` prefix (`TM.INT.260110-0017`) added at `done`.
- Voucher: `active -> invalidated` (on reprint) or `active -> redeemed`.

## Skills

If the tool's skill resolver fails, read the file directly from `.claude/skills/<name>/SKILL.md` and execute its steps. Never invoke a project skill by name.

| Skill                        | When to Use                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------------- |
| `add-api-endpoint`           | Replace a TL scaffold with real logic, or add a new REST endpoint                            |
| `add-frontend-feature`       | Add a page or feature under `src/features/`                                                  |
| `add-simpan-kirim-form`      | Wire the `"Simpan"` (localStorage draft) + `"Kirim"` (API persist) two-button pattern        |
| `add-drizzle-migration`      | Add or change a DB table or column                                                           |
| `add-shared-schema`          | Add a cross-cutting literal union or constant to `packages/shared` (not per-endpoint shapes) |
| `add-audit-log`              | Write an `audit_logs` row alongside a domain mutation, in the same transaction               |
| `refactor-large-file`        | Split a file that exceeds 250 lines                                                          |
| `codebase-navigation`        | Trace requests, understand structure                                                         |
| `git-commit`                 | Commit after verification passes                                                             |
| `developer-pre-pr-checklist` | Self-review before requesting Tech Lead review                                               |
| `stop-slop`                  | Remove AI-generic phrasing from prose                                                        |
| `add-maestro-flow`           | Add a Maestro.dev e2e flow under `e2e/maestro/` that proves an AC against the dev server     |

## Work Model: Pre-Assigned + API Scaffold

1. Tech Lead pre-assigns every card in `docs/TASK_BREAKDOWN.md` at sprint planning. Developers do not self-pick from a backlog.
2. Sprint 0 is Tech Lead only: all DB tables, all Drizzle migrations, and every API endpoint as a scaffold that returns a hardcoded response matching `docs/api-specs/`.
3. Backend developer replaces scaffolds with real logic, card by card. Keeps the public HTTP contract identical unless the PR explicitly calls out a deviation.
4. Frontend developers integrate against the scaffold from day one. No one is blocked by anyone.

## Architecture Laws

### File size: MAX 300 lines

- Split at 250 lines proactively.
- When a file exceeds the limit, create `<name>-impl/` with submodules. See `refactor-large-file` skill.

### Backend Module Structure

Each module has three shared files at its root, plus one folder per HTTP endpoint.

```
src/modules/<service>/
  <service>.route.ts           # withRbac-wrapped handlers, consumed by app/api/v1/.../route.ts
  <service>.repository.ts      # all Drizzle queries for the module (shared across endpoints)
  <service>.schema.ts          # shared base entity schema + module-local enums

  <endpoint>/
    <endpoint>.handler.ts      # Next.js route-handler body
    <endpoint>.service.ts      # business logic for this endpoint
    <endpoint>.schema.ts       # request + response Zod + OpenAPI operation descriptor
    <endpoint>.test.ts
```

Each Next.js `app/api/v1/<path>/route.ts` re-exports verbs from `<service>.route.ts`:

```typescript
export {
  listWorkOrders as GET,
  createWorkOrder as POST,
} from "@/modules/work-orders/work-orders.route";
```

No `createRoute()`. Next.js route handlers are plain functions. OpenAPI is generated from the per-endpoint operation descriptor via `@asteasolutions/zod-to-openapi` in `src/lib/openapi.ts`; Scalar serves the UI via `@scalar/nextjs-api-reference` at `/api/v1/docs`.

### Frontend Feature Structure (MVP)

```
features/<feature>/
  <feature>.api.ts           # apiClient calls (Model)
  <feature>.presenter.ts     # useXxxPresenter() hook
  <feature>.view.tsx         # JSX only; consumes the presenter
```

### `"Simpan"` and `"Kirim"` Contract

- `"Simpan"` never calls the API. It serializes form state to `localStorage` via `@/lib/local-draft`. Key format: `terral:draft:<feature>:<scope>:<user_id>`.
- `"Kirim"` calls the API (`POST /work-orders` for create, `PATCH /work-orders/:id` for edit, `PATCH /work-orders/:id/process` for final process) and calls `clearDraft(...)` on success.
- Attachments are uploaded on file select (multipart), never stored in `localStorage`.
- On logout the UI calls `clearAllDraftsFor(user.id)`.

## Bun Runtime (not Node)

| Use                                                           | Do not use                                  |
| ------------------------------------------------------------- | ------------------------------------------- |
| `bun <file>`                                                  | `node`, `ts-node`                           |
| `bun test`                                                    | `jest`, `vitest`                            |
| `Bun.password.hash` / `Bun.password.verify` (bcrypt, cost 12) | `bcrypt`, `bcryptjs`, `argon2` npm packages |
| `bun install`                                                 | `npm`, `yarn`, `pnpm`                       |
| `bun run <script>`                                            | `npm run`                                   |
| `Bun.file()`                                                  | `fs.readFile()`                             |
| `drizzle-orm/bun-sql` + `Bun.SQL`                             | `drizzle-orm/postgres-js`, `postgres`, `pg` |
| `Bun.$\`cmd\``                                                | `execa`                                     |

Bun auto-loads `.env`. No dotenv.

## Verification Gate

Run before marking any task complete:

```bash
bun run type-check
bun run lint
bun run fmt
bun run test
bun run build
```

## Code Discovery Protocol

Before writing code:

1. `grep -r "pattern" src/` to find existing implementations.
2. Read 3 to 5 similar files. Match the pattern.
3. Check `src/lib/` for utilities. Do not reinvent.
4. Check types in `src/modules/*/<service>.schema.ts` and `packages/shared/src/`. Reuse, do not duplicate.

## Naming

| Element     | Pattern               | Example                   |
| ----------- | --------------------- | ------------------------- |
| Files       | kebab-case            | `create.service.ts`       |
| Folders     | kebab-case            | `work-orders/`            |
| Functions   | camelCase, verb-first | `createWorkOrder`         |
| Types       | PascalCase            | `CreateWorkOrderInput`    |
| Constants   | SCREAMING_SNAKE       | `MAX_ATTACHMENT_SIZE_MB`  |
| Zod schemas | camelCase + Schema    | `createWorkOrderSchema`   |
| DB tables   | camelCase, plural     | `workOrders`, `auditLogs` |
| SQL column  | snake_case            | `delivery_note_number`    |

All identifiers are English. UI copy is Bahasa Indonesia, lives in view files as string literals.

## Type Safety

- Explicit return types on all exported functions.
- No `any`. Use `unknown` + type guards.
- No `as`. Use proper narrowing.
- No `!` assertions. Handle null / undefined explicitly.
- No TypeScript `enum`. Use string literal unions.
- Zod schemas are the source of truth. Derive types with `z.infer<>`.

## Error Handling

```typescript
export class NotFoundError extends Error {
  code = "NOT_FOUND";
  status = 404;
}
export class ConflictError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
    this.status = 409;
  }
}
// etc. in lib/errors.ts
```

Never throw raw `Error` from service code. Use domain errors. The `lib/http.ts` wrapper maps them to the API envelope.

## Testing

```typescript
import { describe, it, expect, beforeEach, mock } from "bun:test";
```

- Arrange-Act-Assert. One `it` per error condition.
- Isolated: `mockReset()` in `beforeEach`. No shared mutable state.
- Mock at `../../db/client` only. Never mock intermediate modules (services, repositories) because `mock.module()` is global.

## Database

- Schema via Drizzle migrations only. Never alter manually.
- Every multi-table write uses `db.transaction()`.
- Every mutable table has `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at`, `updated_at`.
- Audit log writes are atomic with the originating write.
- Migration Serialization: `bun run db:generate` runs exactly once per PR, after rebasing. See `add-drizzle-migration` skill.

## Git

### Branches and PRs

- Direct push to `main`, `test`, `dev` is blocked.
- Feature branches target `dev`. Tech Lead promotes `dev -> test` manually. Release PR from `test -> main` cut by Tech Lead.
- **Reviewer: Tech Lead only.** Developer self-review against `docs/CODE_REVIEW_CHECKLIST.md` happens before review is requested.

### Commits

Format: `<type>(<scope>): <subject>`. Max 80 chars first line.

Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `perf`.

Imperative mood. Reference task id when applicable: `[BE-S1-08]`. Never add `Co-Authored-By`.

## Absolute Prohibitions

| Violation                      | Why                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------ |
| `// TODO`, `// FIXME`          | Ship complete code. Only exception: deferred-FK below.                         |
| `// simplified for now`        | No partial implementations (except Tech Lead API scaffold, which is explicit). |
| Magic numbers or strings       | Use named constants.                                                           |
| `catch(e) { console.log(e) }`  | Handle errors properly.                                                        |
| Duplicating functions          | Search first, reuse.                                                           |
| Files over 300 lines           | Split.                                                                         |
| `any` type                     | Use proper types.                                                              |
| Dead code                      | Delete.                                                                        |
| `node`, `npm`, `jest`          | This is a Bun project.                                                         |
| Raw `process.env` / `Bun.env`  | Use `@/lib/config`. Exceptions: `drizzle.config.ts`, `scripts/*.ts`.           |
| Direct DB writes in handlers   | Use repository layer.                                                          |
| Business logic in handlers     | Use service layer.                                                             |
| Indonesian identifiers in code | All code is English. UI copy is Bahasa Indonesia in view files only.           |

### Deferred FK (the only permitted TODO)

```typescript
// TODO(DB-03): add .references(() => workOrders.id) blocked on DB-03
```

The PR body lists each deferred FK and the unblocking task.

## Context Recovery Checklist

If context was compacted, re-verify:

- [ ] Terral, not tatanan. Next.js App Router, not Hono.
- [ ] Roles: `fieldman_1`, `fieldman_2`, `super_admin`.
- [ ] SPK status: `ongoing -> ready_to_process -> done` with `display_number` prefix (`TM.INT.260110-0017`).
- [ ] Voucher: `active -> invalidated` on reprint, `active -> redeemed` on QR scan.
- [ ] `work_order_number` format `YYMMDD-XXXX`, daily reset via Redis `INCR work-order:counter:YYMMDD` plus Postgres fallback `work_order_daily_counters`.
- [ ] Passwords hashed with `Bun.password.hash(..., { algorithm: "bcrypt", cost: 12 })`. Never import a bcrypt npm package.
- [ ] `"Simpan"` = localStorage draft via `@/lib/local-draft`. `"Kirim"` = API call that clears the draft.
- [ ] `"Create SPK"` uniqueness checks on `delivery_note_number` and `delivery_order_number` only (plus mandatory + FK).
- [ ] Fieldman 1 cannot edit `"Jenis Order"` (`order_type`) or `"Uang Jalan Dimuka"` (Super Admin only, AC-10.02).
- [ ] `"Uang Jalan Tambahan"` is a Super Admin action, independent voucher with its own QR, redeems independently.
- [ ] Attachments: four mandatory categories + optional `others` (multi).
- [ ] UI Bahasa Indonesia; schema and identifiers English.
- [ ] S3: one shared bucket with `dev/`, `test/`, `prod/` prefixes.
- [ ] Deploy policy: all image builds are manual. Dev via `workflow_dispatch`, Test via `workflow_dispatch`, Prod via GitHub Release. Push to any branch runs CI only.
- [ ] Tech Lead is the sole reviewer.
- [ ] Tasks are pre-assigned in `docs/TASK_BREAKDOWN.md`; every endpoint was scaffolded in Sprint 0.

## Quick Reference

```bash
bun run dev              # http://localhost:3000 (UI + /api/v1)

bun run db:generate      # after rebasing, exactly once per PR
bun run db:migrate
bun run db:seed
bun run db:studio

bun run type-check
bun run test
bun run lint
bun run fmt
bun run build
bun run complete-check   # type-check + lint + fmt + test + build

bun run e2e              # Maestro web flows against http://localhost:3000
bun run e2e:smoke        # only `smoke` tag — boot health
bun run e2e:flow <path>  # single Maestro flow file

docker compose up db redis -d
docker compose logs -f
```

E2E flows live under `e2e/maestro/`. Authoring guide:
`docs/E2E_TESTING.md`. Use the `add-maestro-flow` skill when a sprint card
touches UI behaviour mapped to an `AC-XX.YY`.
