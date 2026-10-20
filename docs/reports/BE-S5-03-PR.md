# feat(reporting): implement GET /reporting/purchase-material [BE-S5-03]

## Task Reference

- Task ID: BE-S5-03
- User Story: US-R07 to US-R12, US-R31
- Sprint: Sprint 5 — Rekapitulasi (Pembelian, Penjualan, Uang Jalan) + Export
- AC covered: AC-R07.01 to AC-R07.05, AC-R08.01 to AC-R08.04, AC-R09.01 to AC-R09.06, AC-R11.01, AC-R31.01 to AC-R31.05
- Specs: `api-specs/08-reporting.md §8.1`, `technical-specs/13-reporting-strategy.md`, `technical-specs/06-data-model.md §6.8`

## Target Branch

- [x] dev
- [ ] test (sprint promotion)
- [ ] main (release)

## What Changed

- **Repository Refactoring & Material Queries (`src/modules/reporting/reporting.repository.ts`, `reporting-repository-impl/`)**:
  - Proactively split `reporting.repository.ts` into sub-modules under `src/modules/reporting/reporting-repository-impl/` (`purchase-haulage.queries.ts`, `purchase-material.queries.ts`, `types.ts`) adhering strictly to the <250 lines coding standard rule.
  - Implemented `findPurchaseMaterialRows` and `countAndSumPurchaseMaterial` joining `work_orders`, `vehicles`, `locations`, `materials`, and `work_order_volumes` for completed (`status = 'done'`) and Trucking & Material (`order_type = 'trucking_material'`) work orders.
  - Sourced `NO. DO BDS` (`work_orders.delivery_order_number`), `NO. S/J BDS` (`work_orders.delivery_note_number`), `TANGGAL` (`work_orders.order_date`), `NAMA PEMASOK` (via `work_orders.origin_location_id -> locations.name`), and `NAMA MATERIAL` (`materials.name`).
  - Implemented cascading filters: `Tanggal` -> `Nama Pemasok` (`origin_id`) -> `Nama Material` (`material_id`).
- **Reporting Schema Whitelist (`src/modules/reporting/reporting.schema.ts`)**:
  - Defined `PURCHASE_MATERIAL_SORT_COLUMNS` whitelist for non-relational columns (`tanggal`, `no_do_bds`, `no_sj_bds`, `qty_ton`, `qty_m3`).
  - Unsourced financial columns (`harsat`, `dpp`, `ppn`, `total`) and relational master-data columns (`nama_pemasok`, `nama_material`, `nopol`) are rejected with 400 `ValidationError` ("Kolom pengurutan tidak valid").
- **Purchase Material Service & Handler (`src/modules/reporting/purchase-material/`)**:
  - `purchase-material.schema.ts`: Defined Zod schemas with `origin_id` query input, row output, totals, and response payload.
  - `purchase-material.service.ts`: Implemented `purchaseMaterialService` with 62-day date window validation, parallel database execution for paginated rows and sums, sequential 1-indexed row numbering across pages, and `computePurchaseMaterialVisibleColumns` auto-hiding `nama_pemasok` and/or `nama_material` when their respective filter (`origin_id`, `material_id`) resolves to exactly 1 value (MRTM `TRM_HID_009` to `TRM_HID_012`).
  - `purchase-material.handler.ts`: Route handler extracting parameters, validating inputs with Zod, and formatting sort/date errors.
- **Next.js API Route (`src/app/api/v1/reporting/purchase-material/route.ts`)**:
  - Registered GET endpoint wrapped with `withRbac(["super_admin"], purchaseMaterialHandler)` and JSDoc OpenAPI annotations.
- **OpenAPI Specification (`openapi.json`)**:
  - Regenerated with `bun run openapi:generate`, adding `GET /api/v1/reporting/purchase-material` documentation.
- **Unit & Integration Tests (`src/modules/reporting/purchase-material/purchase-material.test.ts`)**:
  - 33 unit tests covering:
    - 62-day date window validation (past boundary, range span, chronological order, single day).
    - MRTM auto-hide rules `TRM_HID_009` through `TRM_HID_012` (`nopol` and `no_do_bds` never hidden) using `origin_id` and `material_id`.
    - Query condition scoping to `status = 'done'` and `order_type = 'trucking_material'`.
    - Cascading filter query generation (`origin_id` -> `material_id`).
    - Service pagination, sequential row indexing, and aggregate total mapping (`toFixed(3)`).
    - Sorting whitelist verification (`tanggal`, `no_do_bds`, `no_sj_bds`, `qty_ton`, `qty_m3`) and rejection of relational (`nama_pemasok`, `nama_material`, `nopol`) and unsourced financial columns (`harsat`, `dpp`, `ppn`, `total`).
    - Required date parameter enforcement.

## Why

- Satisfies sprint card `BE-S5-03` allowing Super Admin to inspect Rekapitulasi Pembelian Material scoped to `trucking_material` with cascading filters (`origin_id` -> `material_id`), origin-location-sourced `"Nama Pemasok"`, `NO. DO BDS` column, and automatic column hiding according to MRTM rules.

## How to Test

1. Run purchase-material unit tests:
   ```bash
   bun test src/modules/reporting/purchase-material/purchase-material.test.ts
   ```
2. Run full test suite:
   ```bash
   bun test
   ```
3. Run complete verification gate:
   ```bash
   bun run type-check
   bun run lint
   bun run fmt
   bun run build
   ```

---

## Pre-PR Checklist

- [x] I have read and verified every applicable item in [`docs/CODE_REVIEW_CHECKLIST.md`](../CODE_REVIEW_CHECKLIST.md).
- [x] `bun run type-check`, `bun test`, `bun run lint`, `bun run fmt`, and `bun run build` all pass locally.
- [x] Task card in `docs/TASK_BREAKDOWN.md` is `BE-S5-03`.
- [x] No `.env`, `*.pem`, or other secret files committed.
- [x] No `docker-compose.yml` or local port overrides staged.
- [x] Zero `any` types used across all source files.
- [x] Proactive file splitting applied (no file exceeds 250 lines).
