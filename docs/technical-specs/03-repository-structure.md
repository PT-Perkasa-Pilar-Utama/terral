# 3. Repository Structure

## 3.1 Layout

Terral is a Next.js application at the repository root, with one shared package. No `apps/` nesting, because we have a single deployable app. Next.js App Router already provides UI + API in one project.

```
terral/                                   # git@github.com:PT-Perkasa-Pilar-Utama/terral.git
├── src/
│   ├── app/                              # Next.js App Router
│   │   ├── (auth)/
│   │   │   └── login/page.tsx
│   │   ├── (app)/                        # authenticated shell (topbar + sidebar)
│   │   │   ├── layout.tsx
│   │   │   ├── work-orders/
│   │   │   │   ├── ongoing/page.tsx
│   │   │   │   ├── ready/page.tsx
│   │   │   │   ├── done/page.tsx
│   │   │   │   ├── create/page.tsx
│   │   │   │   └── [id]/
│   │   │   │       ├── view/page.tsx
│   │   │   │       ├── edit/page.tsx
│   │   │   │       ├── process/page.tsx
│   │   │   │       └── additional-travel-allowance/page.tsx
│   │   │   ├── audit/page.tsx
│   │   │   └── master-data/
│   │   │       ├── customers/page.tsx
│   │   │       ├── materials/page.tsx
│   │   │       ├── locations/page.tsx
│   │   │       ├── travel-allowance-rates/page.tsx
│   │   │       ├── vehicles/page.tsx
│   │   │       ├── drivers/page.tsx
│   │   │       └── users/page.tsx
│   │   ├── print/                        # print-only layouts (no chrome)
│   │   │   ├── work-orders/[id]/page.tsx
│   │   │   ├── vouchers/[id]/page.tsx
│   │   │   └── additional-vouchers/[id]/page.tsx
│   │   └── api/
│   │       └── v1/
│   │           ├── auth/
│   │           │   ├── login/route.ts
│   │           │   ├── logout/route.ts
│   │           │   └── refresh/route.ts
│   │           ├── work-orders/
│   │           │   ├── route.ts
│   │           │   └── [id]/
│   │           │       ├── route.ts
│   │           │       ├── submit/route.ts
│   │           │       ├── process/route.ts
│   │           │       ├── additional-travel-allowance/route.ts
│   │           │       └── attachments/route.ts
│   │           ├── audit/
│   │           │   ├── route.ts
│   │           │   └── export/route.ts
│   │           ├── storage/route.ts
│   │           ├── documents/
│   │           │   ├── work-orders/[id]/route.ts
│   │           │   ├── vouchers/[id]/
│   │           │   │   ├── route.ts
│   │           │   │   ├── reprint/route.ts
│   │           │   │   └── redeem/route.ts
│   │           │   └── additional-vouchers/[id]/route.ts
│   │           ├── master-data/
│   │           │   ├── customers/route.ts
│   │           │   ├── materials/route.ts
│   │           │   ├── locations/route.ts
│   │           │   ├── travel-allowance-rates/route.ts
│   │           │   ├── vehicles/route.ts
│   │           │   ├── drivers/route.ts
│   │           │   └── users/route.ts
│   │           ├── docs/
│   │           │   ├── route.ts          # Scalar UI via @scalar/nextjs-api-reference
│   │           │   └── openapi.json/
│   │           │       └── route.ts      # generated OpenAPI document
│   │           └── health/
│   │               ├── route.ts          # aggregate health
│   │               ├── db/route.ts
│   │               ├── redis/route.ts
│   │               ├── s3/route.ts
│   │               └── services/route.ts # per-service status
│   ├── modules/                          # Backend modules. Each module has three shared files at its root + one folder per endpoint.
│   │   ├── auth/
│   │   │   ├── auth.route.ts             # withRbac-wrapped handlers, consumed by app/api/v1/auth/.../route.ts
│   │   │   ├── auth.repository.ts        # all Drizzle queries for the module
│   │   │   ├── auth.schema.ts            # shared base shapes + module-local enums
│   │   │   ├── login/
│   │   │   │   ├── login.handler.ts
│   │   │   │   ├── login.service.ts
│   │   │   │   ├── login.schema.ts       # request + response Zod + OpenAPI operation
│   │   │   │   └── login.test.ts
│   │   │   ├── logout/
│   │   │   │   ├── logout.handler.ts
│   │   │   │   ├── logout.service.ts
│   │   │   │   ├── logout.schema.ts
│   │   │   │   └── logout.test.ts
│   │   │   └── refresh/
│   │   │       ├── refresh.handler.ts
│   │   │       ├── refresh.service.ts
│   │   │       ├── refresh.schema.ts
│   │   │       └── refresh.test.ts
│   │   ├── work-orders/
│   │   │   ├── work-orders.route.ts
│   │   │   ├── work-orders.repository.ts
│   │   │   ├── work-orders.schema.ts
│   │   │   ├── create/                   # create.{handler,service,schema,test}.ts
│   │   │   ├── list/
│   │   │   ├── detail/
│   │   │   ├── update/
│   │   │   ├── submit/
│   │   │   ├── process/
│   │   │   ├── additional-travel-allowance/
│   │   │   ├── attachments-upload/
│   │   │   ├── attachments-list/
│   │   │   └── attachments-delete/
│   │   ├── audit/                        # audit.{route,repository,schema}.ts + list/ + export/
│   │   ├── storage/                      # storage.{route,repository,schema}.ts + upload/ + presign/
│   │   ├── documents/                    # documents.{route,repository,schema}.ts + one folder per endpoint
│   │   ├── master-data/
│   │   │   ├── customers/                # customers.{route,repository,schema}.ts + list/ create/ update/ delete/
│   │   │   ├── materials/                # same layout
│   │   │   ├── locations/
│   │   │   ├── vehicles/
│   │   │   ├── drivers/
│   │   │   ├── travel-allowance-rates/   # list/ create/ update/ delete/ lookup/
│   │   │   └── users/
│   │   ├── reporting/                    # reporting.{route,repository,schema}.ts + list/ filter-options/ export/ endpoints keyed by {report}: purchase-haulage, purchase-material, sale-material, sale-haulage, travel-allowance (Super Admin, read-only)
│   │   └── health/                       # health.{route,repository,schema}.ts + aggregate/ db/ redis/ s3/ services/
│   ├── features/                         # Frontend features. MVP pattern: api + presenter + view per feature.
│   │   ├── auth/
│   │   │   ├── login.api.ts
│   │   │   ├── login.presenter.ts
│   │   │   └── login.view.tsx
│   │   ├── work-orders/
│   │   │   ├── create-work-order.api.ts
│   │   │   ├── create-work-order.presenter.ts
│   │   │   ├── create-work-order.view.tsx
│   │   │   ├── edit-work-order.api.ts
│   │   │   ├── edit-work-order.presenter.ts
│   │   │   ├── edit-work-order.view.tsx
│   │   │   ├── view-work-order.view.tsx
│   │   │   ├── process-work-order.api.ts
│   │   │   ├── process-work-order.presenter.ts
│   │   │   ├── process-work-order.view.tsx
│   │   │   ├── additional-travel-allowance.api.ts
│   │   │   ├── additional-travel-allowance.presenter.ts
│   │   │   └── additional-travel-allowance.view.tsx
│   │   ├── audit/                        # audit-trail.{api,presenter,view}
│   │   ├── master-data/                  # one api+presenter+view triplet per entity
│   │   └── reporting/                    # one api+presenter+view triplet per report page
│   ├── components/                       # shared UI primitives
│   ├── hooks/                            # shared React hooks
│   ├── lib/
│   │   ├── api-client.ts
│   │   ├── config.ts
│   │   ├── constants.ts
│   │   ├── errors.ts
│   │   ├── http.ts                       # jsonOk / jsonError envelope helpers
│   │   ├── jwt.ts
│   │   ├── qr.ts
│   │   ├── work-order-number.ts
│   │   ├── s3.ts
│   │   ├── openapi.ts                    # OpenAPI registry + buildOpenApiDocument()
│   │   └── local-draft.ts                # localStorage draft helpers ("Simpan" pattern)
│   ├── middleware/                       # route handler helpers
│   │   ├── auth.ts
│   │   ├── rbac.ts
│   │   ├── rate-limit.ts
│   │   └── audit-log.ts
│   ├── db/
│   │   ├── client.ts
│   │   ├── schema/
│   │   │   ├── users.ts
│   │   │   ├── customers.ts
│   │   │   ├── materials.ts
│   │   │   ├── locations.ts
│   │   │   ├── vehicles.ts
│   │   │   ├── drivers.ts
│   │   │   ├── travel-allowance-rates.ts
│   │   │   ├── work-orders.ts
│   │   │   ├── work-order-volumes.ts
│   │   │   ├── work-order-attachments.ts
│   │   │   ├── vouchers.ts
│   │   │   ├── voucher-redemptions.ts
│   │   │   ├── audit-logs.ts
│   │   │   ├── work-order-daily-counters.ts
│   │   │   └── index.ts
│   │   ├── migrations/
│   │   ├── migrate.ts
│   │   ├── seed-dev.ts
│   │   ├── seed-prod.ts
│   │   └── seed-qa.ts
│   └── proxy.ts                          # Next 16 global proxy (CSP, security headers, request id). Renamed from `middleware.ts`.
├── packages/
│   └── shared/                           # Cross-cutting enums + constants only. No request or response schemas here.
│       ├── src/
│       │   ├── role.ts                   # z.enum(["fieldman_1","fieldman_2","super_admin"]) + type
│       │   ├── work-order-status.ts      # z.enum(["ongoing","ready_to_process","done"]) + type
│       │   ├── order-type.ts             # z.enum(["trucking_only","trucking_material"])
│       │   ├── vehicle-type.ts           # z.enum(["internal","external"])
│       │   ├── voucher.ts                # voucher type + voucher status enums
│       │   ├── attachment-category.ts    # the five category literal values
│       │   ├── location-type.ts          # z.enum(["origin","destination","bidirectional"])
│       │   ├── constants.ts              # small shared constants (e.g., MAX_ATTACHMENT_SIZE_MB default)
│       │   └── index.ts                  # barrel re-exports
│       └── package.json
├── public/
├── deploy/
│   ├── dev/
│   │   ├── docker-compose.app.yml        # hosted Dev app machine
│   │   ├── docker-compose.db.yml         # hosted Dev DB machine
│   │   ├── .env.app.example              # Dev app machine env template
│   │   └── .env.db.example               # Dev DB machine env template
│   ├── test/
│   │   ├── docker-compose.app.yml        # hosted Test app machine
│   │   ├── docker-compose.db.yml         # hosted Test DB machine
│   │   ├── .env.app.example              # Test app machine env template
│   │   └── .env.db.example               # Test DB machine env template
│   ├── prod/
│   │   ├── docker-compose.app.yml        # hosted Prod app machine
│   │   ├── docker-compose.db.yml         # hosted Prod DB machine
│   │   ├── .env.app.example              # Prod app machine env template
│   │   └── .env.db.example               # Prod DB machine env template
│   ├── nginx-app.conf
│   └── nginx-db.conf
├── scripts/
│   ├── setup-dev.sh
│   ├── generate-jwt-keys.ts
│   ├── reset-db.sh
│   └── import-master-data.ts
├── docker-compose.yml                    # local developer postgres + redis
├── Dockerfile
├── docs/
├── .claude/skills/
├── .github/
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.ts
├── drizzle.config.ts
├── tsconfig.json
├── package.json                          # workspaces: ["packages/*"]; root is the main app
├── bun.lock
├── CLAUDE.md
├── AGENTS.md
├── GEMINI.md
└── README.md
```

## 3.2 Monorepo Tooling

- Bun workspaces. Root `package.json` declares `"workspaces": ["packages/*"]`. The root itself is the main Next.js app, so only shared sub-packages live under `packages/`.
- No Turborepo or Nx. One app plus one package is too small to justify a build orchestrator.
- `packages/shared` exposes cross-cutting literal unions (role, work order status, order type, vehicle type, voucher type, voucher status, attachment category, location type) and a small constants file. It does not host request or response schemas. Imports use the path alias `@terral/shared`.

## 3.3 Naming Conventions

| Item                  | Convention                    | Example                            |
| --------------------- | ----------------------------- | ---------------------------------- |
| Folders               | `kebab-case`                  | `work-orders/`, `master-data/`     |
| TypeScript files      | `kebab-case`                  | `create.service.ts`                |
| React component files | `kebab-case`                  | `work-order-table.view.tsx`        |
| Test files            | Source name + `.test`         | `work-orders.service.test.ts`      |
| Constants             | `SCREAMING_SNAKE_CASE`        | `MAX_ATTACHMENT_SIZE_MB`           |
| Variables / functions | `camelCase`, verb first       | `createWorkOrder`                  |
| Types / interfaces    | `PascalCase`                  | `CreateWorkOrderInput`             |
| Zod schemas           | `camelCase` + `Schema` suffix | `createWorkOrderSchema`            |
| DB table objects      | `camelCase`, plural           | `workOrders`, `auditLogs`          |
| Environment variables | `SCREAMING_SNAKE_CASE`        | `DATABASE_URL`, `S3_BUCKET_PREFIX` |

All code identifiers are English. Business labels shown to users are Bahasa Indonesia and live in view files as string literals.

## 3.4 Where Schemas Live

One rule:

- Request and response Zod schemas for an endpoint live inside that endpoint's folder: `src/modules/<service>/<endpoint>/<endpoint>.schema.ts`. The OpenAPI operation descriptor for the endpoint lives in the same file.
- The entity schema used across an entire module (e.g. `workOrderSchema`) lives at the module root: `src/modules/<service>/<service>.schema.ts`. Endpoint schemas compose on top of it.
- Cross-cutting literal unions and constants (role, work order status, attachment category, etc.) live in `packages/shared`. No per-endpoint shapes go there.

See [05-module-definitions.md §5.1 and §5.3](05-module-definitions.md) for the full pattern.

## 3.5 File Size Rule

No `.ts` or `.tsx` file exceeds **300 lines**. Files approaching **250 lines** are split proactively into an `<name>-impl/` directory with focused submodules. See [`../CODING_STANDARD.md`](../CODING_STANDARD.md) §1.
