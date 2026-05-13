---
name: codebase-navigation
description: Use when finding code, tracing a request end-to-end, understanding data flow, or locating the file that owns a responsibility in Terral. Includes grep patterns and a quick reference map.
---

# Skill: codebase-navigation

## When to Use

You need to find where something is implemented, trace a request from click to DB row, or figure out which file owns a responsibility.

## Steps

### Find a feature by name

```bash
# Files related to the SPK workflow
grep -r "work_order_number" src/ --include="*.ts" -l

# Where a function is defined
grep -rn "function createWorkOrderService" src/ --include="*.ts"

# All usages of a type
grep -rn "CreateWorkOrderInput" src/ packages/ --include="*.ts"
```

### Trace a backend request end-to-end

```
src/app/api/v1/<path>/route.ts  ->  src/modules/<service>/<service>.route.ts
                                ->  src/modules/<service>/<endpoint>/<endpoint>.handler.ts
                                ->  src/modules/<service>/<endpoint>/<endpoint>.service.ts
                                ->  src/modules/<service>/<service>.repository.ts
                                ->  src/db/client.ts (Bun.SQL)
```

1. Find the Next.js route file:

   ```bash
   cat src/app/api/v1/work-orders/route.ts
   ```

2. Read `src/modules/<service>/<service>.route.ts` to see which wrapped handler each verb name refers to, and which endpoint folder the underlying handler lives in.
3. Open the endpoint folder. Inside are four files: handler (HTTP boundary), service (business logic), schema (Zod + OpenAPI), test.
4. Open the module-root `<service>.repository.ts` to see the Drizzle queries the service uses.
5. Cross-reference with `src/db/schema/<entity>.ts` for column shapes.

### Trace a frontend interaction end-to-end

```
page.tsx  ->  src/features/<feature>/<feature>.view.tsx
          ->  src/features/<feature>/<feature>.presenter.ts
          ->  src/features/<feature>/<feature>.api.ts
          ->  /api/v1/...  (backend chain above)
```

```bash
find src/app -name "page.tsx" | xargs grep -l "CreateSpk"
```

### Understand the data model

```bash
ls src/db/schema/
cat src/db/schema/work-orders.ts
```

Permission matrix: `docs/technical-specs/06-data-model.md` §6.4 and §6.5.

### Role-aware endpoints

```bash
# withRbac wiring for a module
cat src/modules/work-orders/work-orders.route.ts

# All modules' RBAC wiring at once
grep -rn "withRbac" src/modules/ --include="*.route.ts"
```

### OpenAPI and Scalar

- The spec is **generated at build time** by `next-openapi-gen` from JSDoc on each `src/app/api/v1/**/route.ts` (look for `@tag`, `@body`, `@response`, `@auth`, `@openapi`).
- Generator config: `next.openapi.json` at the repo root.
- Generator output: `public/openapi.json` (served at `/openapi.json`).
- Scalar UI: `src/app/api/v1/docs/route.ts` returns inline HTML that loads the standalone Scalar bundle and points it at `/openapi.json`.
- Regenerate the spec with `bun run openapi:generate` (one-shot) or `bun run openapi:watch` (during development). `bun run build` does it automatically.

### SPK status and voucher state machines

- Status: `docs/technical-specs/05-module-definitions.md` §5.6. Code in the services of `src/modules/work-orders/submit/` and `src/modules/work-orders/process/`.
- Voucher: same file §5.7. Code in `src/modules/documents/documents.service.ts` plus reprint and redeem endpoint folders.

### Work-order-number generator

`src/lib/work-order-number.ts`. Redis key `work-order:counter:YYMMDD`. Postgres fallback via `work_order_daily_counters`.

### Draft (`"Simpan"`) pattern

`src/lib/local-draft.ts` (`saveDraft`, `readDraft`, `clearDraft`, `clearAllDraftsFor`). Keys are `terral:draft:<feature>:<scope>:<user_id>`.

## Quick Reference Map

| You want to know                                 | Look here                                                                            |
| ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Next.js route registration                       | `src/app/api/v1/<path>/route.ts`                                                     |
| Per-service verb wiring with RBAC                | `src/modules/<service>/<service>.route.ts`                                           |
| Business logic for an endpoint                   | `src/modules/<service>/<endpoint>/<endpoint>.service.ts`                             |
| Request + response Zod + OpenAPI for an endpoint | `src/modules/<service>/<endpoint>/<endpoint>.schema.ts`                              |
| Endpoint tests                                   | `src/modules/<service>/<endpoint>/<endpoint>.test.ts`                                |
| Shared base entity schema for a module           | `src/modules/<service>/<service>.schema.ts`                                          |
| Drizzle queries for a module                     | `src/modules/<service>/<service>.repository.ts`                                      |
| Cross-cutting enums + constants                  | `packages/shared/src/`                                                               |
| DB tables (Drizzle)                              | `src/db/schema/`                                                                     |
| DB migrations                                    | `src/db/migrations/`                                                                 |
| Frontend presenter                               | `src/features/<feature>/<feature>.presenter.ts`                                      |
| Frontend API calls                               | `src/features/<feature>/<feature>.api.ts`                                            |
| Frontend JSX                                     | `src/features/<feature>/<feature>.view.tsx`                                          |
| Auth + RBAC middleware                           | `src/middleware/auth.ts`, `src/middleware/rbac.ts`                                   |
| OpenAPI generator config                         | `next.openapi.json` (root)                                                           |
| Generated OpenAPI spec                           | `public/openapi.json` (regenerated by `bun run openapi:generate`)                    |
| Scalar UI route                                  | `src/app/api/v1/docs/route.ts`                                                       |
| Typed fetch wrapper                              | `src/lib/api-client.ts`                                                              |
| JSON envelope helpers                            | `src/lib/http.ts`                                                                    |
| localStorage draft helpers                       | `src/lib/local-draft.ts`                                                             |
| Env config                                       | `src/lib/config.ts`                                                                  |
| Domain errors                                    | `src/lib/errors.ts`                                                                  |
| QR helpers                                       | `src/lib/qr.ts`                                                                      |
| Work order number helpers                        | `src/lib/work-order-number.ts`                                                       |
| S3 wrapper                                       | `src/lib/s3.ts`                                                                      |
| Permission matrix                                | `docs/technical-specs/06-data-model.md` §6.4 and §6.5                                |
| SPK status state machine                         | `docs/technical-specs/05-module-definitions.md` §5.6                                 |
| Voucher state machine                            | `docs/technical-specs/05-module-definitions.md` §5.7                                 |
| `"Simpan"` / `"Kirim"` contract                  | `docs/technical-specs/05-module-definitions.md` §5.8 + `docs/CODING_STANDARD.md` §11 |
| API endpoint specs                               | `docs/api-specs/<NN>-<service>.md`                                                   |
| Sprint task list (pre-assigned)                  | `docs/TASK_BREAKDOWN.md`                                                             |
| Business acceptance criteria per sprint          | `docs/business/acceptance-criteria-breakdown/acceptance-criteria-sprint-<n>.md`      |
| UI textual design per role                       | `docs/business/textual-design-<role>.md`                                             |
