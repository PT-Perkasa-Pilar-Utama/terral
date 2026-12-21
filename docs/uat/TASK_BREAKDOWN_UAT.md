# Task Breakdown — UAT Feedback

- **Version:** 1.1.0
- **Date:** 2026-09-01
- **Status:** Active

---

## How to Use This Document

The table below is a concise list for the sprint board. Each task has a **Detail** section (click `▶`) below the table containing full context, decisions, expectations, and technical guidance.

**Tasks are ordered by dependency** — prerequisite tasks always appear higher. Work from top to bottom.

Columns:

- **Card ID**: identifier for branch names and commits. Format `<BE|FE|DB>-CR-<NN>`.
- **PM Card Title**: short title for the sprint board.
- **Task Description**: developer instructions.
- **Owner**: assigned role.
- **Difficulty**: 🔴 Major / 🟢 Minor.
- **Est**: estimated developer-days.

## Estimation Summary

Assumption: 1 Working Day = 8 Hours, Monday–Friday.

- **Frontend (FE):** 17.3 Working Days (138.4 Hours) — 28 Tasks
- **Backend (BE):** 17.0 Working Days (136.0 Hours) — 26 cards (25 active; **BE-CR-14 cancelled**)
- **Database (DB):** 0.5 Working Days (4 Hours) — 3 cards (2 active; **DB-CR-02 cancelled**)

> **Timeline (Parallel 1 FE & 1 BE):** ~17.5 Working Days (~3.5 Calendar Weeks), determined by the longest workload (BE + DB at 17.5d, now marginally ahead of FE at 17.3d).

---

## Backend (BE) Tasks

| Card ID      | PM Card Title                                | Task Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Owner | Difficulty | Est  |
| :----------- | :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---- | :--------- | :--- |
| **BE-CR-01** | **Record Submitted At Time**                 | Add `submitted_at` field to SPK list and detail response schemas (`work-orders.schema.ts`), repository query select objects (`work-order-list.queries.ts`, `work-order.queries.ts`), mapping services (`list.service.ts`, `detail.service.ts`), and repository types. Follow pattern of existing `completed_at`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-02** | **Remove Satuan Column from Material Excel** | **Scope:** the `"unit"`/`"Satuan"` Master Category type is **kept** — do NOT touch `packages/shared/src/category.ts`, the 6 Category services, or the category seed. Only drop the `"Satuan Standar"` column from the three Material Excel flows (Template, Import, Export). On Import, leave `default_unit` **blank** (no auto-derive — the earlier Trucking→RIT/else→ton rule is dropped); a later phase adds a unit picker. Requires relaxing `default_unit` (`z.enum(["ton","m3","RIT"])`) to also accept `""` in both `materialCreateSchema` and the response `materialSchema` so blank rows survive Import + List + Export Zod. Update test fixtures.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-03** | **Cascade Cache Invalidation**               | Build a centralized cache relationship map and `invalidateCascadeCache` helper in `src/lib/cache.ts`: Category → [Supplier, Customer, Material, Vehicle, Travel Allowance Rate]; Supplier → [Vehicle]; Location → [Travel Allowance Rate]. Normalize entity inputs defensively (strip `mdcache:` prefix and handle singular aliases). Call `invalidateCascadeCache` in each parent/leaf entity's Update, Delete, Import, and Create services (after transaction commit), plus Bulk Delete (BE-CR-15). Do NOT convert the Work Order submit/create services — they keep plain `invalidateCacheNamespace`, which stays exported. Follow fail-silent pattern. Update mocks across all 37 test files that mock `@/lib/cache` (global `mock.module`), retargeting assertions from `invalidateCacheNamespace` to `invalidateCascadeCache`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | BE1   | 🔴 Major   | 1.5d |
| **BE-CR-04** | **Advanced Tokenized Search**                | Create a `tokenizeSearch()` utility in `src/lib/utils.ts`. Modify **only `%...%`-wildcard** list/search findXxx predicates (leave wildcard-less exact/uniqueness/bulk-import `ilike` untouched; layer on top of the existing `V-` strip and role-normalization) — each token → OR across all columns, inter-token → AND. Plate number: strip spaces with `REPLACE(…, ' ', '')`. Done tab SPK: search box stays limited to `work_orders` columns; relation dropdown is **Customer-only** — do NOT add `vehicle_id`/`driver_id` (see FE-CR-22). **Column scope per client (step 8):** Drivers→`name` only, Locations→`name` only; Customer/Supplier→all columns; Categories→`name`, `type`, & mapped display label (`CATEGORY_TYPE_LABELS`); Material/Vehicle/Uang-Jalan→all columns by default with per-column tickbox layered on by **BE-CR-23**; Ongoing/Ready all-column search also owned by **BE-CR-23**; voucher-redemptions unchanged (work_order_number + drivers.name). Scope: all 8 master-data impl queries (including `findCategories` + `categories-list/*` `?q=` + FE `categories.api.ts`/`categories.presenter.ts`) + locations + audit + work-order list + voucher-redemptions. **Tokenize both halves of every list/count pair** (`work-order-list` findWorkOrders+countWorkOrders, `voucher-redemptions` list+count blocks) or the paginated `total` desyncs from the rows; skip the predicate on zero tokens. **NB:** `master-data.repository.ts` exceeds the 300-line law → split it (`refactor-large-file`) as part of this card; ship in the same release as DB-CR-01. **Also (copy fix, step 9):** correct the contradictory plate-number note in `vehicles-template.service.ts` — it says "tanpa spasi" but the example `B 1234 XYZ` uses spaces; plates are stored WITH spaces (search strips them via the REPLACE predicate), so remove "tanpa spasi". | BE1   | 🔴 Major   | 1.5d |
| **BE-CR-05** | **Single-Session Enforcement**               | In the Login service, call existing `invalidateUserSessions(userId)` before saving the new session JTI (reversing order causes instant self-logout). Don't rebuild JTI/Redis tracking. Ensure Silent Token Refresh doesn't trigger invalidation. Update Redis mock in `login.test.ts` to include `smembers`/`set`/`del`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-06** | **Soft Delete Normalization**                | Make `stripDeletedSuffix()` null-preserving via **function overloads** (no `<T>` generic — a generic needs `as`, which CODING_STANDARD forbids), then apply it at all relational JOIN points to Master Data across `work-orders`, `documents`, and `audit` modules: Customer (`code`), Material (`code`), Vehicle (`plateNumber`), Driver (`code`, `name`), Supplier (`code`, `name`), Location (`code`, `name`), Category (`name`). SPK-list `driver.name` wrap gated on BE-CR-12's Driver JOIN. Audit before/after diff snapshots out of scope.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-07** | **Sidebar Qty Badge**                        | Create a new endpoint `GET /work-orders/summary-counts` — aggregate `COUNT` query per status (ongoing, ready_to_process). Follow standard per-endpoint folder structure (`src/modules/work-orders/summary-counts/`). Map missing status rows to `0` by default. RBAC same as the SPK list endpoint. No Redis cache integration.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-08** | **Lock SPK Date (No Backdate)**              | Reject `order_date` other than today WIB (`Asia/Jakarta`) via a **Create-only wrapper schema** (`createWorkOrderApiSchema`) used only by `create.handler.ts` — leaves the shared `createWorkOrderRequestSchema` (FE Create + Edit resolvers) untouched, so historical Edit SPK isn't broken. Update `create/` test fixtures to dynamic today WIB. **Matrix + `update.test.ts` edits owned by BE-CR-09; ship in one PR with it.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-09** | **Fieldman ACL Permissions**                 | Remove `order_date` + `has_travel_allowance` from `EDITABLE_FIELDS.ongoing.fieldman_1`. Remove `order_date` from `EDITABLE_FIELDS.ready_to_process.fieldman_2`. For DO Number (fieldman_2): pass `currentWo.deliveryOrderNumber` into `checkDisallowedFields` (its one caller is `updateService` in `update.service.ts`), build a local `new Set(editableFields[status][role])` copy from the param already passed in and `.add("delivery_order_number")` only when DO is empty/null — never mutate the singleton Set. Keep the logic in `update.validation.ts` (`update.service.ts` remains well within the oxlint `max-lines` gate). Audit log needs no code — `delivery_order_number` in `fieldsToLog` already captures it in-transaction. In `update.test.ts`, the voucher-toggle test (`"invalidates voucher if travel allowance is toggled off"`) already uses `actorRole: "super_admin"` — no change needed there; add regression tests (including a `deliveryOrderNumber: null` fixture). **Owns all `update.matrix.ts` + `update.test.ts` edits (superset of BE-CR-08); ship both in one PR.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-10** | **Read-Only UJ Tambahan**                    | Remove `additional_travel_allowance_amount` from `workOrderPatchSchema` in `work-orders.schema.ts`. Clean up unreachable dead mutation code (`handleAdditionalAllowanceUpdate`) and delete `update-allowance-helper.ts` (bringing `update.service.ts` under 300 lines). Expand `update.test.ts` to assert service-layer rejection across all role/status combinations. **Co-ship with FE-CR-08 (shared `WorkOrderPatch` build break).**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-11** | **Fix OrderType Prefix Leak**                | Remove the fallback concatenation logic in the SPK print service. Always use raw `work_order_number` across all statuses. Update Ongoing list table to directly display `work_order_number`. Update print unit test assertions.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-12** | **SPK List Table Columns**                   | Add Driver JOIN **and destination-location JOIN (for Ongoing "Lokasi Tujuan")** to the SPK list query. Drop `workOrderVolumes` JOIN. Remove `order_type` and `completion_date` from `workOrderListItemSchema`. Add `driver` and `completed_at` (`submitted_at` is added by **BE-CR-01** — do not re-declare it in the schema, query select, or service mapping). Add additive column `order_date_set_at` (populated from `created_at`, updated on `order_date` change in Create/Update services). Update `list.service.ts` to return serialized date+time for `order_date`, and update `MOCK_RESPONSE` / `list.test.ts`. **Depends on:** BE-CR-01 (merge to `dev` first). **Must be shipped in the same PR as FE-CR-17. Land before BE-CR-16** (shared `completion_date` / `workOrderVolumes` removal).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-13** | **Table Sorting (Global)**                   | **Sortable columns are an explicit per-entity whitelist, NOT "all columns".** Master Data (6 sortable entities): Pelanggan/Pemasok (`code`,`name`,`inisial`), Barang-Jasa (`code`,`name`), Lokasi (`code`,`name`), Kendaraan (`plate_number`,`volume`), Sopir (`code`,`name`). **Kategori column NOT sortable; Uang Jalan (travel-allowance) NO sorting; Kategori entity & Users no sort.** Add optional `sortBy`(enum)+`sortOrder` to those 6 `<entity>-list.schema.ts`; dynamic builders with `NULLS LAST` on nullable (`inisial`,`volume`) + stable secondary sort. Update Redis cache keys across the 5 caching services. SPK: enum whitelist `work_order_number`,`order_date`,`submitted_at`,`completed_at` on `sort`/`order`; per-status enforcement (Ongoing: SPK+Tgl SPK; Ready +Tgl Selesai; Done +Tgl Selesai Input); everything else falls back to `created_at`. Move `findLocations` to `locations.queries.ts` to keep repo <300 lines. **Depends on:** BE-CR-12 (merge-coupling on `work-order-list.queries.ts`; sort itself no longer needs the driver column).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-14** | **Audit Trail Adjustments** — ~~CANCELLED~~  | **Cancelled: audit trail has no sort feature.** No `sortBy`/`sortOrder` on `auditListQuerySchema`, no dynamic ORDER BY, no application-level sort. Whole card dropped (it was 100% sort work). The `audit.repository.ts` → `audit.queries.ts` split it used to own is no longer forced here — the file is 292 lines and stays under the 300-line cap without the sort additions; if the other audit-editing cards (BE-CR-01/06/16/17) collectively push it over, whichever card trips the limit does the `refactor-large-file` extraction (BE-CR-06 already carries that fallback). See FE-CR-12.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | BE1   | ⚪ N/A     | 0d   |
| **BE-CR-15** | **Bulk Delete Master Data**                  | Create a `POST /bulk-delete` endpoint in each of the 8 Master Data modules (except `users`). Deduplicate IDs and validate with `.min(1)`. Update repository `deleteX` signatures to support custom/unique per-row suffixes (preventing `_d_${Date.now()}` timestamp collisions on full unique indexes). Reuse transactional delete queries and per-row audit logging within a single `db.transaction()`. Invalidate cache after commit via existing per-entity glob (fail-silent). RBAC `super_admin`. **BE-CR-03** (cascade cache) is an optional upgrade, not a blocker.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-16** | **Drop SPK Completion Date**                 | Clean up **all** references to `completion_date`/`completionDate` in Backend: 4 Zod schemas, 3 query/repo files, 4 services. Clean both writers (`process.service.ts` and `update-volume-helper.ts`). Update the 5 WO-volume tests, but **keep** the audit `FIELD_LABEL_MAP` and its `audit/list/list.test.ts` assertions. Update truthy volume guard in `findWorkOrderDetailById` (change `row.volume.completionDate` to `row.volume.volumeUnit`). **BE-CR-12 lands first** and already strips `completion_date` from `workOrderListItemSchema` + `work-order-list.queries.ts`, so those two removals are expected no-ops here (only `types.ts` + `work-order.queries.ts` remain as query/repo edits — verify, do not re-add the join). **Ordering:** Land in the **same PR as DB-CR-03** (`DROP COLUMN` migration) due to Drizzle type-check coupling. Ships atomically with **FE-CR-14** in the monolithic batch release. **Depends on:** BE-CR-12 (replacement timestamp source).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-17** | **Manual Voucher Redemption**                | Change prefix "V-" → "VCH-" in `resolveVoucherNumber` and update search regex in `voucher-redemptions.queries.ts`. Use the first 8 hex characters of `vouchers.id` as the Voucher Code — print on physical receipts (both primary and additional voucher print services). Carry the code on the existing `?t=` param (service disambiguates `/^[0-9a-f]{8}$/i` vs QR token — handlers unchanged); scan-by-code does the 8-char prefix match with collision guard and returns the full `voucher_id`; redeem locks by that full id (no prefix search) with row lock + active-status check. Write `"MANUAL"` to `qr_token_used` in `voucher_redemptions` (NOT NULL constraint). Add `redemption_method` indicator (`"qr"` vs `"manual"`) to audit log. Add net-new Redis rate limiting (fail-open on outage) on both manual redeem and manual lookup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-18** | **Auto-Invalidate Vouchers on Done**         | In `process.service.ts`, within the existing Done transaction: query all `active` vouchers for the SPK via `findActiveVouchersByWorkOrderId` with row locks (`FOR UPDATE`), call `invalidateVoucher` for each row, and write per-row audit logs (`entityType: "voucher"`, `action: "update"`). Already `redeemed` vouchers remain unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-19** | **Reprint Archive API**                      | Build archive print capability in both modules (Voucher UJ and Additional UJ) via a shared utility function. Render PDF from historical data without any DB mutation. Add "ARCHIVE"/"ALREADY REDEEMED" marker text to the template. RBAC: `fieldman_1` + `super_admin`. The regular reprint endpoint (which rejects non-active) remains unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-20** | **Editable Code ID (Gap Filling)**           | Add optional `code` field (regex with a Bahasa message; NOTE: schema is shared with the FE modal resolver) to Create/Update schemas for Customer/Supplier. Add `findCustomerByCode`/`findSupplierByCode` and widen `updateCustomer`/`updateSupplier` patch type. Parse the roller `nextCode` numerically; validate manual number (reject if `>=` next code or `<= 0`). Catch active-code duplicates AND the `ux_*_code` unique-violation as `DUPLICATE_*_CODE`. Update services bypass roller/duplicate check if `code` is unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-21** | **Generate PDF SPK**                         | Add dedicated PDF endpoints for SPK and Voucher documents using a pure JS/TS PDF engine (e.g. `pdfkit`/`pdf-lib`) compatible with `oven/bun:1.3-slim`. Forbid headless browser/Puppeteer (crashes in slim Debian runtime). Respect BE-CR-11 prefix invariant. Fix `create.service.ts` to return `primaryVoucherId` (unblocking **FE-CR-23**). New endpoints separate from HTML print.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-22** | **Fix Storage Probe Timeout**                | Export and raise `PROBE_TIMEOUT_MS` in `src/lib/timeout.ts` from 200ms to 500ms, and update `src/modules/health/probe/probe.service.ts` to consume the shared constant for `checkDb()`, `checkRedis()`, and wrap `checkS3()`'s `list()` call. Resolves intermittent S3 and infrastructure probe timeouts during health checks that cause false `degraded` status, HTTP 503 aggregate responses, and Docker unhealthy container states.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | BE1   | 🟢 Minor   | 0.1d |
| **BE-CR-23** | **Column-Scoped Search (Tickbox)**           | Add optional `searchColumns` (array, validated against a per-entity column whitelist) to the list schemas + tokenized query builders for **Materials, Vehicles, Travel-allowance-rates** (client wants per-column tickbox): when present, the tokenized predicate ORs only the selected columns; when absent, defaults to search-all (BE-CR-04 behavior). Also enable **all-column tokenized search on WO Ongoing/Ready** — extend `findWorkOrders` + `countWorkOrders` search to OR across joined `customers.name`, `vehicles.plateNumber` (REPLACE-space canonical predicate), `drivers.name`, and `destination_location.name`, gated by an optional `searchColumns` param; Done tab search stays limited to the 4 `work_orders` columns. Add the params to `list.schema.ts`. **Depends on:** BE-CR-04 (tokenizer), BE-CR-12 (driver + destination-location JOIN on the list query). **Ships with:** DB-CR-01 (`locations.name` GIN).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-24** | **WO Completion-Date Filters**               | Add optional date-range params to the WO list query (`findWorkOrders` + `countWorkOrders`) and `list.schema.ts`: `submitted_from`/`submitted_to` (Tgl Selesai = `submitted_at`) and `completed_from`/`completed_to` (Tgl Selesai Input = `completed_at`). Ongoing keeps only the `order_date` range (unchanged); Ready adds the submitted range; Done adds both. Apply as `gte`/`lte` on the respective columns (these are `timestamptz`, so wrap bounds as UTC-day `Date` objects per the `voucher-redemptions.queries.ts` convention — not the `order_date` raw-string pattern) and AND-combine with existing `q`, `customer_id`, and `order_date` range (tokenize/filter both halves of the list/count pair). **Depends on:** BE-CR-01 (`submitted_at`), BE-CR-12 (`completed_at`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-25** | **Cashier Redemption Date-Type Filter**      | In `voucher-redemptions.queries.ts` (list + count/summary), add an optional `date_field` param (`"issued_at"` \| `"redeemed_at"`, default `"redeemed_at"`) so the existing `dateFrom`/`dateTo` range applies to either `vouchers.issued_at` (Tanggal Cetak) or `vouchers.redeemed_at` (Tanggal Pencairan). No new column needed — both timestamps already exist. Keep the base `status = "redeemed"` filter. Add `date_field` to the redemption-list request schema **and thread it through `list.handler.ts` (searchParams read) + `list.service.ts` (pass-through to both query fns)** — the handler/service map params by hand, so a schema-only change no-ops. **Independent.**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-26** | **Distinguish Session-Revoked Error Code**   | `authenticate()` (`src/middleware/auth.ts`) and `refresh.service.ts` currently collapse every 401 cause — expired JWT, malformed token, deleted user, and a JTI blacklisted by `invalidateUserSessions` (BE-CR-05's single-session kick) — into the same generic `UnauthorizedError`, `code: "UNAUTHORIZED"`. The device that got kicked by a newer login cannot be told apart from a device whose token simply expired. Add a `reason` param to `invalidateUserSessions` (`src/lib/user-session.ts`) and pass a revoked marker **only from the login single-session kick** (not force-logout/delete/password-change, which share the utility), then have `authenticate()` and `refresh.service.ts` check that value and throw a new `SESSION_REVOKED` code (still HTTP 401) when it matches, falling back to the existing generic `UNAUTHORIZED` for every other failure path (incl. deleted user — whose blacklist check precedes the deleted-user check). Update `docs/api-specs/02-authentication.md` to document the new code on `/auth/refresh`. Update `login.test.ts`, `refresh.test.ts`, and any middleware test mocking the blacklist key to cover both branches. **Depends on:** BE-CR-05 (blacklist mechanism).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | BE1   | 🔴 Major   | 0.8d |

**TOTAL BE: 26 cards (25 active, BE-CR-14 cancelled) — 17.0d (136.0 Hours)**

---

### Backend Detail

<details>
<summary><b>BE-CR-01</b> — Record Submitted At Time</summary>

**Context:** The `submitted_at` column already exists in `work_orders` table schema and is populated when Fieldman 2 completes Section I (`updateWorkOrderStatusToSubmitted`). It is currently omitted from the list and detail API responses.

**Decision:** The `submitted_at` column is exposed to the API so Frontend can display when Fieldman 2 completed Section I.

**Expectation:** SPK list and detail API responses include the `submitted_at` field (nullable, only populated after the Complete action). This field becomes the source for the "Completion Date" column in the Ready to Process tab (**FE-CR-17**).

**Task:**

1. In `src/modules/work-orders/work-orders.schema.ts`, add `submitted_at: isoTimestamp.nullable()` to both `workOrderListItemSchema` and `workOrderDetailSchema`. In `workOrderDetailSchema`, mirror the existing `completed_at` field. Note `workOrderListItemSchema` has **no** `completed_at` (it carries `completion_date`, an `isoDate` from `workOrderVolumes.completionDate` — a different concept); there, add `submitted_at` alongside `updated_at` and mirror the `updated_at`/`created_at` timestamp-string mapping instead.
2. In `src/modules/work-orders/work-orders-repository-impl/work-order-list.queries.ts`, add `submitted_at?: Date | null` to `WorkOrderSearchResultRow`, and in `src/modules/work-orders/work-orders-repository-impl/types.ts`, add `submittedAt: Date | null` to `WorkOrderDetailRepositoryRow`.
3. In `src/modules/work-orders/work-orders-repository-impl/work-order-list.queries.ts`, include `submitted_at: workOrders.submittedAt` in the select object of `findWorkOrders`.
4. In `src/modules/work-orders/work-orders-repository-impl/work-order.queries.ts`, `findWorkOrderDetailById` references `completedAt` in **two** places — add `submittedAt` to both: (a) `submittedAt: workOrders.submittedAt` in the `.select({...})` object, and (b) `submittedAt: row.submittedAt` in the final row-mapping return object. Omitting (b) fails `type-check` once `submittedAt` is required on `WorkOrderDetailRepositoryRow`.
5. In `src/modules/work-orders/list/list.service.ts` and `src/modules/work-orders/detail/detail.service.ts`, map repository `submitted_at` / `submittedAt` to ISO timestamp string (`row.submitted_at ? row.submitted_at.toISOString() : null` or `toIsoString(row.submittedAt)`).
6. In `src/modules/work-orders/list/list.schema.ts`, update `MOCK_RESPONSE` data items to include `submitted_at: null`.
7. Update test fixtures and mock rows in `src/modules/work-orders/list/list.test.ts`, `src/modules/work-orders/detail/detail.service.test.ts`, `src/modules/work-orders/detail/detail.handler.test.ts`, and `src/modules/work-orders/additional-travel-allowance/additional-travel-allowance.test.ts` to satisfy `WorkOrderDetailRepositoryRow` / `WorkOrderSearchResultRow` TypeScript types.

</details>

<details>
<summary><b>BE-CR-02</b> — Remove Satuan Column from Material Excel</summary>

**Decision:** The Master Category type `"unit"`/`"Satuan"` **stays in the system — do NOT delete it.** The only change is to remove the `"Satuan Standar"` column from the three **Material** Excel flows: Template, Import, and Export. On Import, the material's `default_unit` is left **blank** — no auto-derive. (The earlier decision "Satuan auto-determined by the system: Jasa Angkut (Trucking Only) = RIT, else = ton" is dropped; the user asked to leave it empty for now because a follow-up phase will let users choose the unit.)

**Expectation:** The `"unit"` category type continues to work everywhere (forms, API, category Excel, seed) — untouched. The Material Template/Import/Export sheets no longer have a `"Satuan Standar"` column. Imported materials are created with a blank `default_unit`; existing materials keep whatever unit they already have. No category data is deleted (see the now-cancelled **DB-CR-02**).

**Task:**

1. **Do NOT touch the category type.** Leave `packages/shared/src/category.ts` (all 4 definitions), the 6 Category services (`categories-create/update/list/template/import/export`), and `src/db/seed-data-modules/categories.ts` (`{ type: "unit", name: "ton" }` / `{ type: "unit", name: "m3" }`) exactly as they are. This card no longer removes the `"unit"` type — that entire branch of the prior plan is cancelled.
2. In `src/modules/master-data/materials-template/materials-template.service.ts`, remove the `"Satuan Standar"` header (currently column 4 in the `headers` array), its cell note, and its column dropdown validation. Template header row becomes `["Kode", "Nama Barang/Jasa", "Kategori"]`.
3. In `src/modules/master-data/materials-import/materials-import.service.ts`:
   - Stop reading `raw["Satuan Standar"]` and delete the `lowerUnit` → `"ton"`/`"m3"`/`"RIT"` normalization branch (currently lines ~54–59). Do **not** add auto-derive logic.
   - Set `default_unit` to `""` (blank) for every imported row. Widen the local `parsedRows` type and the downstream `defaultUnit: "ton" | "m3" | "RIT"` annotations (also in the insert path, ~lines 36/146) to include `""`.
4. **Relax the `default_unit` schema to accept blank** (`src/modules/master-data/master-data.schema.ts`): both `materialCreateSchema.default_unit` and the response `materialSchema.default_unit` are `z.enum(["ton", "m3", "RIT"])`. Add `""` as an allowed value (e.g. `z.enum(["ton", "m3", "RIT", ""])`) so a blank-unit material both passes Import validation **and** round-trips through the List and Export responses without crashing Zod. The DB column `default_unit varchar(10) NOT NULL` (`src/db/schema/master.ts`) is satisfied by `""`, so **no DB migration is needed**. Trade-off to note in the PR: `materialCreateSchema` is shared with the manual Create/Edit endpoint, so this also lets the API accept a blank unit there — acceptable for now (the FE form still requires a selection); the follow-up "unit picker" phase will re-tighten this.
5. In `src/modules/master-data/materials-export/materials-export.service.ts`, remove `"Satuan Standar"` from the `headers` array and drop the `"Satuan Standar": m.defaultUnit` cell from the row mapping, matching the Template/Import changes.
6. In `src/modules/master-data/materials-import/materials-import.test.ts`, update the spreadsheet fixtures to omit the `"Satuan Standar"` column and assert imported rows get a blank `default_unit`. Remove the old auto-derive (Trucking→RIT / else→ton) assertions. Check `materials-template`/`materials-export` tests for any assertion on the `"Satuan Standar"` column and update them too.

</details>

<details>
<summary><b>BE-CR-03</b> — Cascade Cache Invalidation</summary>

**Context:** Editing a Category/Supplier/Location name → child tables that JOIN still show the old name until the Redis cache 60s TTL expires. Same bug occurs after bulk Import, Delete, and Bulk Delete.

**Decision:** Fixed comprehensively with Cascade Cache Invalidation — every master data entity mutation clears the cache for all related child tables via a centralized helper.

**Expectation:** Reloading a child page immediately shows updated data, without waiting for TTL. Cache invalidation failures don't abort the main transaction.

**Task:**

1. In `src/lib/cache.ts`, define a centralized relationship map (`CACHE_RELATIONSHIP_MAP`) and an `invalidateCascadeCache(entity: string)` helper:
   - `categories` → `["mdcache:categories:*", "mdcache:customers:*", "mdcache:materials:*", "mdcache:suppliers:*", "mdcache:vehicles:*", "mdcache:travel-allowance-rates:*"]`
   - `suppliers` → `["mdcache:suppliers:*", "mdcache:vehicles:*"]`
   - `locations` → `["mdcache:locations:*", "mdcache:travel-allowance-rates:*"]`
   - Leaf entities (`customers`, `materials`, `vehicles`, `drivers`, `travel-allowance-rates`) map to their own self namespace `["mdcache:<entity>:*"]`.
   - Normalize the input `entity` string defensively (strip leading `mdcache:`, trailing `:*`, and map singular aliases like `category` → `categories`, `supplier` → `suppliers`, `location` → `locations`, `driver` → `drivers`, `material` → `materials`, `vehicle` → `vehicles`, `travel-allowance-rate` → `travel-allowance-rates`) before looking up in `CACHE_RELATIONSHIP_MAP`. Fall back to `[`mdcache:${normalizedEntity}:\*`]` if unmapped.
   - Wrap in a top-level `try ... catch` and execute invalidations via `Promise.all` over `invalidateCacheNamespace` to preserve the fail-silent contract. Keep `invalidateCacheNamespace` exported for non-master-data callers (e.g. Work Order services).
   - Perf note: a parent mutation (`categories`) now fires up to 6 concurrent `KEYS`-glob `EVAL`s instead of 1. `KEYS` is O(N)-blocking, but this matches the existing invalidation pattern and `mdcache:*` is small with a 60s TTL — acceptable at current scale; revisit (e.g. `SCAN` or tagged keys) if the cache set grows large.
2. In all 32 master data mutation services (across all 8 entities: parent and leaf), replace single-namespace `invalidateCacheNamespace` calls with `await invalidateCascadeCache(entity)`, called **after** `db.transaction()` commits (maintaining the fail-silent pattern):
   - **Category:** `categories-update.service.ts`, `categories-delete.service.ts`, `categories-import.service.ts`, `categories-create.service.ts`
   - **Supplier:** `suppliers-update.service.ts`, `suppliers-delete.service.ts`, `suppliers-import.service.ts`, `suppliers-create.service.ts`
   - **Location:** `locations-update.service.ts`, `locations-delete.service.ts`, `locations-import.service.ts`, `locations-create.service.ts`
   - **Leaf Entities:** `customers-*.service.ts`, `materials-*.service.ts`, `vehicles-*.service.ts` (including `resolve-and-insert.ts`), `drivers-*.service.ts`, `travel-allowance-rates-*.service.ts` (for full architecture uniformity across all master data mutation services)
   - Note: **BE-CR-15** (Bulk Delete) will directly reuse `invalidateCascadeCache(entity)` when implemented.
   - **Do NOT convert the Work Order services** `work-orders/submit/submit.service.ts` and `work-orders/create/create.service.ts` — they keep the plain `invalidateCacheNamespace("mdcache:drivers:*"|"mdcache:vehicles:*")` calls. Their invalidation is self-namespace (driven by the `excludeOngoing` availability filter), not a name-JOIN cascade, so cascade would be semantically wrong there. These two are the only remaining `invalidateCacheNamespace` callers after this card.
3. Create unit test suite `src/lib/__tests__/cache.test.ts` to verify `CACHE_RELATIONSHIP_MAP` resolution (including string normalization and singular alias handling) and `invalidateCascadeCache` execution (including Redis failure tolerance).
4. In `*.test.ts` for all 32 master data mutation service test files, list test files, and work order test files mocking `@/lib/cache` (**37 files total** currently mock `@/lib/cache`), update `mock.module("@/lib/cache", ...)` to export `invalidateCascadeCache: mockInvalidateCascadeCache` alongside `invalidateCacheNamespace`. Because Bun's `mock.module` is global, add the new export to **every** cache mock — including the list-service and Work Order tests that don't call cascade — so an incomplete mock cannot leak into a later cascade-using test and throw `invalidateCascadeCache is not a function`.
   - **Retarget, don't just add:** in the 32 mutation-service tests the existing assertion `expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:<entity>:*")` will now FAIL — the service calls `invalidateCascadeCache("<entity>")` and the mocked cascade fn means the real `invalidateCacheNamespace` inside it never runs. Replace those assertions with `expect(mockInvalidateCascadeCache).toHaveBeenCalledWith("<entity>")` and assert it fires after transaction commit. Leave the Work Order tests asserting on `invalidateCacheNamespace` (submit/create are not converted).

</details>

<details>
<summary><b>BE-CR-04</b> — Advanced Tokenized Search</summary>

**Context:** List/search Drizzle predicates use `ilike(column, '%full_query%')` — multi-word searches, plate numbers without spaces, and reversed word order don't match. (Note: many other `ilike(col, value)` calls are wildcard-less uniqueness/exact/bulk-import lookups and are explicitly out of scope — see step 2.)

**Decision:** All search (Master Data, SPK, Autocomplete) upgraded to per-word tokenization. **Column scope per entity follows step 8** — NOT "all columns" uniformly. The Done tab gets a **Customer-only** relation dropdown (No. Polisi / Sopir removed — see FE-CR-22). Install `pg_trgm` GIN indexes.

**Expectation:** "Budi Hino" → split into `["Budi","Hino"]`, each token OR across all columns, inter-token AND; "batu split" finds "Split Batu Alam" across all Master Data submenus including Manajemen Kategori. "b ah" vs "B 9888 AH" matches (strip spaces). Done tab: search box limited to `work_orders` columns; Customer/Plate/Driver via UUID FK dropdown filter.

**Task:**

1. Create `tokenizeSearch(query)` in `src/lib/utils.ts` — split on spaces, discard empty, lowercase. Cap token count (e.g. ≤10) and pass tokens as bind params, never string-interpolate into `sql`. **If tokenization yields zero tokens (whitespace-only `q`), skip the search predicate entirely — never emit an empty `and()`/`or()`.**
2. Scope: all **8** `findXxx` queries in `master-data-repository-impl/*.queries.ts` — including `findCategories` in `categories.queries.ts` (add optional `q` on `categoriesListQuerySchema`/`categoriesListHandler`/`categoriesListService` and replace the client-side `.includes()` filter in `categories.api.ts`/`categories.presenter.ts` so Manajemen Kategori uses server-side tokenized search; note `findLocations` was moved to `locations.queries.ts`), `work-order-list.queries.ts` (findWorkOrders + countWorkOrders), `master-data.repository.ts` (findAvailableVehicles/Drivers), `voucher-redemptions.queries.ts`, plus `audit.repository.ts` WO-search (or explicitly leave it legacy). **Convert ONLY predicates using the `%...%` wildcard pattern** — every wildcard-less `ilike(col, value)` is a uniqueness/exact/bulk-import lookup and must stay untouched. Tokenization must **layer on top of**, not replace, the existing normalizations: the `V-` prefix strip in `voucher-redemptions.queries.ts` and the role-normalization predicate in `users.queries.ts` (which normalizes both the `role` column and the query — `replace(replace(role,'_',''),' ','')`). **Apply each explicitly per-token:** (a) for voucher search, strip `V-` from the raw `q` **before** tokenizing (the prefix is only meaningful on the leading token — don't strip it from every token); (b) for `users.queries.ts` role search, run the same `replace(replace(...))` normalization on **each** token and OR it into that token's clause, so a role match survives tokenization. **Tokenize both halves of every list/count pair, or the paginated `total` desyncs from the returned rows:** `work-order-list.queries.ts` has two separate functions with duplicated search blocks (`findWorkOrders` and `countWorkOrders`), and `voucher-redemptions.queries.ts` has two duplicated search blocks (`findGlobalVoucherRedemptions` list query and `countAndSumGlobalVoucherRedemptions` count/summary query) — edit both identically in each. The master-data `findXxx` queries (such as `findCustomers` in `customers.queries.ts`) reuse a single shared `conditions` array for count + list, so one edit covers both there.
3. Plate number special case. **Canonical predicate (pin this exact string — DB-CR-01 byte-matches it):** `replace(plate_number, ' ', '')` — all lowercase, no `lower()`/`upper()` wrapper. Tokens are already lowercased by `tokenizeSearch`, and `ILIKE` over a `gin_trgm_ops` index is case-insensitive, so no case-wrap is needed or wanted; adding one would force DB-CR-01's expression index to match it or be ignored by the planner. Emit it as ``ilike(sql`replace(${vehicles.plateNumber}, ' ', '')`, `%${token}%`)``. DB-CR-01 must index the **same expression** character-for-character — a raw-column GIN index won't be used; trigram indexes also don't help tokens shorter than 3 chars. The plate predicate is currently a raw-column `ilike` (no REPLACE) in `findVehicles` (`vehicles.queries.ts`) and `findAvailableVehicles` (`master-data.repository.ts`) — this is a genuine addition.
4. Done tab: (A) search box stays limited to the 4 `work_orders` columns — unchanged. (B) The Done relation dropdown is now **Customer-only** (client dropped No. Polisi / Sopir). `customer_id` **already exists** in `FindWorkOrdersParams` and `list.schema.ts`, so **no new param is needed and this step is now a no-op**. Do **NOT** add `vehicle_id`/`driver_id` — that scope was removed. The Ongoing/Ready all-column tokenized search (search across joined customer/vehicle/driver/destination-location columns) is a separate net-new concern owned by **BE-CR-23**.
5. GIN index migration in **DB-CR-01** — this card and DB-CR-01 **must ship in the same release** (the `REPLACE` predicate and its expression index are each dead weight without the other; plate/Done-tab search seq-scans 500K–1M rows without the index).
6. **300-line law:** `master-data.repository.ts` currently exceeds the 300-line limit — adding tokenization there breaches the hard gate. Split it as part of this card (`refactor-large-file`, e.g. move the `findLocations`/`findAvailable*` search bodies into impl submodules). Budget this in the estimate. (`travel-allowance-rates.queries.ts` is near the 250 proactive-split threshold but has headroom.)
7. If tokenizing `audit.repository.ts` (not leaving it legacy), remove the `or(...) as SQL` cast on its WO-search in `findRecordOptions` — CODING_STANDARD forbids `as`; use proper `SQL` typing instead. **Out of scope:** the separate `entityId as unknown as Column` cast in `buildConditions` is in the record-id filter, not the WO-search — do **not** touch it during this same-file edit (avoid scope creep).
8. **Column-scope corrections — tokenize only the columns the client asked for, per entity (not "all columns" everywhere):**
   - **Drivers** (`drivers.queries.ts` `findDrivers`): search **`drivers.name` only**. Drop `code`, `idCardNumber`, `driverLicenseNumber` from the OR predicate (client: "Pencarian advance search di kolom nama sopir"). `findAvailableDrivers` in `master-data.repository.ts` already searches `drivers.name` only — leave it.
   - **Locations** (`master-data.repository.ts` `findLocations`): search **`locations.name` only** (the "Lokasi Asal Tujuan" column). Drop `locations.code` (client: "Pencarian advance search di kolom lokasi asal tujuan").
   - **Categories** (`categories.queries.ts` `findCategories` + FE `categories.presenter.ts`): add tokenized `?q=` search across `categories.name`, `categories.type`, and the mapped Indonesian `Jenis Kategori` label (`CATEGORY_TYPE_LABELS` via SQL `CASE` expression) — each token OR across those columns, inter-token AND — and remove the client-side `.toLowerCase().includes()` filter in `categories.presenter.ts`.
   - **Customers / Suppliers**: keep the full displayed set (`code`, `name`, `inisial`, joined `categories.name`) — client wants "semua kolom", no tickbox.
   - **Materials / Vehicles / Travel-allowance-rates**: keep the existing full column set as the **default** (search-all); the per-column **tickbox** narrowing is layered on top by **BE-CR-23** (client wants tickbox on these three).
   - **Voucher-redemptions**: unchanged — already searches exactly `work_orders.work_order_number` (no voucher, with `V-` strip) + `drivers.name` (diterima oleh), which is exactly the client's two columns.
9. **Plate-number tooltip copy fix (folded in here — same plate/space semantics).** In `src/modules/master-data/vehicles-template/vehicles-template.service.ts`, the ExcelJS cell note on cell (1,1) (~lines 27–28) reads `"Wajib diisi. Nopol Kendaraan tanpa spasi.\nContoh: B 1234 XYZ\nPastikan tidak ada duplikasi nopol."` — the instruction "tanpa spasi" contradicts its own example `B 1234 XYZ`, which contains spaces. Plates are entered/stored **with** spaces (the `vehicles-export` fixtures use `"B 1234 CD"`); this card's REPLACE-space search predicate already makes search space-insensitive, so the entry format stays "with spaces, as shown". Remove the "tanpa spasi" clause (e.g. `"Wajib diisi. Isi Nopol Kendaraan sesuai contoh.\nContoh: B 1234 XYZ\nPastikan tidak ada duplikasi nopol."`). The `vehicles-export` service has no cell note, so no change there. Update any `vehicles-template` test assertion on the note string.

</details>

<details>
<summary><b>BE-CR-05</b> — Single-Session Enforcement</summary>

**Context:** Logging in on a new device doesn't invalidate the old device's session. Session tracking infrastructure (`invalidateUserSessions` in `src/lib/user-session.ts` via JTI + Redis Set `auth:user:${userId}:jtis` + blacklist `auth:blacklist:${jti}`) already exists and is used by Force Logout, User Update, and User Delete.

**Decision:** 1 account = 1 active session. New login → old session is auto-logged-out.

**Expectation:** Logging in on Device B → Device A is immediately rejected on its next request. Device B can still silent refresh multiple times without getting logged out.

**Task:**

1. In `src/modules/auth/login/login.service.ts`, import and call `await invalidateUserSessions(userId)` before saving the new session JTI. Order: invalidate old session → save new JTI. Don't rebuild the JTI/Redis/middleware mechanism. Invalidation MUST come before the `sadd` EVAL block in `login.service.ts` — reversing the order blacklists the new device's own JTIs → instant self-logout.
2. In `src/modules/auth/login/login.test.ts`, update the `redis` mock setup (`mock.module("@/lib/redis", ...)`) to include `smembers`, `set`, and `del`. **Keep the existing `send` mock** — login uses `send` for the `sadd` EVAL block and the other three via `invalidateUserSessions`; do not drop `send` when restructuring the mock (matching the mock pattern in `users-force-logout.test.ts`). Add tests asserting:
   - Calling `loginService` triggers `invalidateUserSessions` for the user.
   - The newly returned access token is NOT in the blacklist. Make this deterministic: have the `smembers` mock return at least one stale JTI so the `set` (blacklist write) path is actually exercised, then decode the returned access token's `jti` and assert it is absent from the blacklisted keys. (With `smembers` returning `[]`, `invalidateUserSessions` short-circuits and the assertion proves nothing.)
3. Ensure the refresh flow (which generates a new access token JTI) doesn't trigger session invalidation — refresh is not a new login. `refresh.service.ts` already does not call the invalidation function; add a regression test: N sequential refreshes on one session all succeed.
4. Login is already NOT fail-silent on Redis (existing `sadd` throws if Redis is down). Keep it strict — do not add fail-silent handling here.

</details>

<details>
<summary><b>BE-CR-06</b> — Soft Delete Normalization</summary>

**Context:** Soft-deleted Master Data names/codes have a hash suffix (`_d_<base36_timestamp>`) appended upon deletion to release unique constraints. The `stripDeletedSuffix(value)` utility exists in `src/lib/utils.ts`, but is currently only called in the Master Data module. When Master Data rows are joined in other modules (SPK, Voucher, Print PDFs, Audit Trail), the raw suffixed strings are exposed.

**Decision:** Strip soft-delete suffixes across all cross-module JOIN points where Master Data entities are returned.

**Expectation:** All places displaying Master Data names/codes from relations show clean values without the `_d_...` hash suffix, even when the underlying record has been soft-deleted. Always preserve `null` / `undefined` values so schema contracts are preserved (verified: the current util returns `""` for falsy input, which is the nullability hazard this card fixes). **Scope note:** only rendered labels/codes are normalized. Audit `before_state` / `after_state` JSON snapshots keep their raw suffixed values and are still shown verbatim in the audit before/after **diff** detail view — normalizing historical diffs is intentionally out of scope for this card. **Verified:** `stripDeletedSuffix` currently lives at `src/lib/utils.ts` and is called **only** from the Master Data module (list + export services); all its existing callers pass non-null `string` fields (e.g. `CustomerWithCategory.category: string`), so the null-preserving refactor does not change their return type or break `type-check`.

**Task:**

1. Refine `stripDeletedSuffix` utility in `src/lib/utils.ts`:
   - Make the util null-preserving so that passing `null` or `undefined` returns the input as-is rather than returning `""`, preserving schema nullability contracts. **Do NOT use a `<T>(value: T): T` generic** — its body requires `value.replace(...) as T`, and `as` is forbidden by CODING_STANDARD (see BE-CR-13 step 7). Instead use **function overloads** with no cast:
     ```ts
     export function stripDeletedSuffix(value: string): string;
     export function stripDeletedSuffix(value: null): null;
     export function stripDeletedSuffix(value: undefined): undefined;
     export function stripDeletedSuffix(
       value: string | null | undefined,
     ): string | null | undefined;
     export function stripDeletedSuffix(
       value: string | null | undefined,
     ): string | null | undefined {
       if (!value) return value;
       return value.replace(/_d_[a-z0-9]+$/, "");
     }
     ```
   - Update unit test assertions in `src/lib/__tests__/utils.test.ts` to verify that `stripDeletedSuffix(null)` returns `null` and `stripDeletedSuffix(undefined)` returns `undefined` (and that a suffixed `string` is still stripped).
2. Review entity-specific suffixed fields:
   - **Customer:** `code` (name is not suffixed)
   - **Material:** `code` (name is not suffixed)
   - **Vehicle:** `plateNumber` / `plate_number`
   - **Driver:** `code`, `name`
   - **Supplier:** `code`, `name`
   - **Location:** `code`, `name` (crucial for origin and destination locations)
   - **Category:** `name`
3. In `src/modules/work-orders/work-orders-repository-impl/`:
   - In `work-order-list.queries.ts` / `list.service.ts`: apply `stripDeletedSuffix` to `customer.code` and `plate_number`. **Verified:** the list query has NO `drivers` JOIN today — do **not** add a `driver.name` wrap until **BE-CR-12** lands its Driver JOIN, or it fails `type-check` on a non-existent field. Add the `driver.name` wrap only in the PR where BE-CR-12 is already merged/present.
   - In `work-order.queries.ts` / `detail.service.ts` (`findWorkOrderDetailById`): apply `stripDeletedSuffix` to `customer.code`, `material.code`, `originLocation.name`, `destinationLocation.name`, `vehicle.plateNumber`, and `driver.name`.
   - In `voucher.queries.ts` (`findVoucherRedemptionsByWorkOrderId`): apply `stripDeletedSuffix` to `receivedByName` (`drivers.name`).
4. In `src/modules/documents/documents-repository-impl/`:
   - In `work-order-print.queries.ts` (`getWorkOrderPrintDetail`): apply `stripDeletedSuffix` to `material.code`, `originLocation.name`, `destinationLocation.name`, `vehicle.plateNumber`, and `driver.name`.
   - In `voucher-print.queries.ts` (`findWorkOrderPrintDetails`): apply `stripDeletedSuffix` to `driverName`, `vehiclePlate`, and `destinationName`.
   - In `voucher-redemptions.queries.ts` (`findGlobalVoucherRedemptions`): apply `stripDeletedSuffix` to `receivedByName` (`drivers.name`).
   - In `voucher-redeem.queries.ts` (`findVoucherScanDetails`): apply `stripDeletedSuffix` to `driverName`, `vehiclePlate`, `originLocationName`, and `destinationLocationName`.
5. In `src/modules/audit/`:
   - In `audit.utils.ts` (`getRecordLabel`): apply `stripDeletedSuffix` when extracting `driverName`, `driverCode`, `vehiclePlate`, `locationName`, `locationCode`, `materialName`, `materialCode`, `customerName`, `customerCode`, `supplierName`, and `supplierCode`, as well as snapshot fallback properties (`s.plateNumber`, `s.plate_number`, `s.name`, `s.code`).
   - In `audit.repository.ts` (`resolveEntityNames` & `findAuditLogsForExport`): apply `stripDeletedSuffix` when populating `nameMap` in `resolveEntityNames` (the `for (...) nameMap.set(r.id, r.name)` loops — values are already null-guarded, so they pass a plain `string`). For the export/list path, the relation fields selected in `findAuditLogsForExport` (`driverName`, etc.) are consumed by `getRecordLabel` (already covered above) — apply the wrap at the actual **output cell-mapping** site (where these fields are written to the exported/listed row), not in the `.select({...})` object, to avoid a no-op edit. `stripDeletedSuffix` is idempotent, so incidental double-application with `getRecordLabel` is harmless.
   - **Coordinate with BE-CR-13:** `audit.repository.ts` is ~282 lines and BE-CR-13 plans a `refactor-large-file` split of it. Sequence these audit edits after/with that split (or extract to `audit.queries.ts`) so the file stays under the 300-line limit. Don't add `any` / `as` / `!`.
6. **Merge ordering:** `work-order-list.queries.ts`, `work-order.queries.ts`, `voucher-redemptions.queries.ts`, and `audit.repository.ts` are also edited by BE-CR-01, BE-CR-12, BE-CR-13, BE-CR-16, and BE-CR-17 — rebase and land BE-CR-06's wraps relative to those (especially the BE-CR-12 driver gate above); the monolithic batch release makes runtime atomic but merge/type coupling is not.
7. Update unit tests in affected modules (`src/lib/__tests__/utils.test.ts`, `work-orders`, `documents`, `audit`) to verify that joined master data fields containing `_d_...` suffixes are returned clean without mutating `null` / `undefined` values.

</details>

<details>
<summary><b>BE-CR-07</b> — Sidebar Qty Badge</summary>

**Context:** Verified against source: `work_orders` table has indexed `status` column typed as `'ongoing' | 'ready_to_process' | 'done'` in `src/db/schema/work-orders.ts`. Existing queries live under `src/modules/work-orders/work-orders-repository-impl/` and are re-exported in `work-orders.repository.ts`. `withRbac(["fieldman_1", "fieldman_2", "super_admin"])` matches the SPK list route permissions.

**Decision:** A lightweight endpoint is created for SPK Ongoing and Ready counts.

**Expectation:** A single endpoint returns `{ ongoing: number, ready_to_process: number }`. Lightweight query — pure COUNT, not fetching all rows and without joining relational tables.

**Task:**

1. Create a new query function `getWorkOrderSummaryCounts` in `src/modules/work-orders/work-orders-repository-impl/work-order-list.queries.ts` (or dedicated `work-order-summary-counts.queries.ts`) and export it from `src/modules/work-orders/work-orders.repository.ts`. Run aggregate query: `SELECT status, COUNT(*) FROM work_orders WHERE status IN ('ongoing', 'ready_to_process') GROUP BY status`.
2. Map query results to `{ ongoing: number, ready_to_process: number }`, explicitly defaulting missing statuses to `0` if no matching rows exist in the database.
3. Create the endpoint folder `src/modules/work-orders/summary-counts/` with 4 files (`summary-counts.handler.ts`, `summary-counts.service.ts`, `summary-counts.schema.ts`, `summary-counts.test.ts`). In `summary-counts.schema.ts`, define `workOrderSummaryCountsResponseSchema` matching the `{ success: true, data: { ongoing: number, ready_to_process: number } }` envelope, **and export its inferred type** `export type WorkOrderSummaryCountsResponse = z.infer<typeof workOrderSummaryCountsResponseSchema>` (the `@response` annotation in step 4 resolves by this PascalCase type name — mirror the `list`/`detail`/`create` schemas, which each export both the schema and its `z.infer` type).
4. Wire route at `src/app/api/v1/work-orders/summary-counts/route.ts` with `withRbac(["fieldman_1", "fieldman_2", "super_admin"], summaryCountsHandler)` and JSDoc `@openapi` annotations (`@tag work-orders`, `@response WorkOrderSummaryCountsResponse`, `@auth bearer`).
5. Run `bun run openapi:generate` to regenerate the OpenAPI spec (output is `./openapi.json` at repo root per `outputDir: "./"`, **not** `public/openapi.json`). This is a generated artifact touched by many BE-CR cards — on rebase, re-run this command to resolve conflicts rather than hand-merging. No Redis cache integration.

</details>

<details>
<summary><b>BE-CR-08</b> — Lock SPK Date (No Backdate)</summary>

**Context:** SPK Date on Create must be locked to the current date in Asia/Jakarta (WIB) timezone to prevent backdating or future dating. Super Admin retains unrestricted edit capabilities in Edit SPK for data corrections. In `update.matrix.ts`, `ongoing.fieldman_1` and `ready_to_process.fieldman_2` currently permit editing `order_date` (removal owned by BE-CR-09). **Crucial architectural guard (verified against source):** `edit-spk.presenter.ts` imports `createWorkOrderRequestSchema` as its RHF resolver, and so does the FE Create form — the schema is shared across three consumers. The safe decoupling is to add the today-WIB rule on a **Create-only wrapper** (`createWorkOrderApiSchema`) used only by `create.handler.ts`, leaving the shared schema (and therefore historical Edit SPK) untouched. Do **not** edit a frontend presenter from this backend card.

**Decision:** SPK Date is locked to today on Create. Only Super Admin can edit order_date (via Edit SPK) without backdate restrictions.

**Expectation:** Create SPK API rejects order_date other than today WIB. Fieldman cannot edit order_date anywhere.

**Task:**

1. Export a WIB date formatter helper `todayJakarta(): string` (e.g. in `src/lib/work-order-number.ts` or `src/lib/utils.ts`) returning `YYYY-MM-DD` using `new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now)`.
2. In `src/modules/work-orders/create/create.schema.ts`, do **NOT** mutate the shared `createWorkOrderRequestSchema` — it has three consumers (backend Create handler, FE Create form resolver, **and** FE Edit form resolver at `edit-spk.presenter.ts`). Adding the today-WIB rule to it directly breaks Edit SPK: a super_admin correcting a historical `order_date` would fail client-side validation. Instead export a **Create-only wrapper** consumed solely by `create.handler.ts`: `export const createWorkOrderApiSchema = createWorkOrderRequestSchema.superRefine((d, ctx) => { if (d.order_date !== todayJakarta()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["order_date"], message: "..." }); })`, and switch the `.safeParse(json)` call in `create.handler.ts` to `createWorkOrderApiSchema`. This leaves both FE forms untouched (no `edit-spk.presenter.ts` change, no `editWorkOrderFormSchema`), so historical Edit SPK is unaffected. **Guard:** the comparison must run **inside** the `superRefine` closure (evaluated per-parse); never bind `todayJakarta()` to a module-load constant, or the server freezes to its boot date and rejects every Create after midnight.
3. **Matrix edit (`order_date` removal from `ongoing.fieldman_1` and `ready_to_process.fieldman_2`) is owned by BE-CR-09** — do not duplicate it here. BE-CR-09's matrix change is a superset of this card's; duplicating it causes a merge conflict / last-writer-wins.
4. In `src/modules/work-orders/create/` test suites (`create.handler.test.ts`, `create.validation.test.ts`, `create.service.test.ts`), update the local `VALID_INPUT` fixtures (each hardcodes `order_date: "2026-01-10"`) to use dynamic `todayJakarta()` and add unit tests verifying rejection of past and future dates. (The static `MOCK_REQUEST` in `create.schema.ts` stays as-is — it is an OpenAPI example, never parsed.)
5. **`update.test.ts` regression tests for fieldman `order_date` → 403 are owned by BE-CR-09** — do not duplicate them here.
6. **Ship in one PR with BE-CR-09**, which owns all `update.matrix.ts` and `update.test.ts` edits. This card owns the date-lock (create-only wrapper schema + `todayJakarta()` helper) only.

</details>

<details>
<summary><b>BE-CR-09</b> — Fieldman ACL Permissions</summary>

**Context:** 3 security holes in the permission matrix + 1 dynamic ACL requirement for DO Number for fieldman_2. Verified against source: `EDITABLE_FIELDS` in `update.matrix.ts` is `Record<status, Record<role, Set<string>>>` — the values are real `Set` objects, so `new Set(EDITABLE_FIELDS[status][role])` is a correct shallow copy. `ready_to_process.fieldman_2` does **not** currently contain `delivery_order_number` (it stays locked in the static matrix — the DO grant is dynamic, per request, never a static-matrix add). **Two constraints the original card got wrong:** (a) `checkDisallowedFields(payload, status, actorRole, editableFields)` in `update.validation.ts` does **not** receive `currentWo` today — `currentWo.deliveryOrderNumber` is only in scope in `update.service.ts`; the dynamic grant therefore requires a signature/parameter change, not a pure internal refactor. (b) `update.service.ts` is within the oxlint `max-lines` gate (with `skipBlankLines`/`skipComments` configured in `.oxlintrc.json`, effective count is ~270 lines, well below the 300-line hard cap). Still, keep all dynamic-ACL logic in `update.validation.ts` for cleanliness, and the call-site change in `updateService` is an in-place argument addition.

**Decision:** Revoke access for 3 fields. Fieldman 2 can fill DO once (if still empty), then it locks. DO grant is computed per request on a local copy; the module-level `EDITABLE_FIELDS` singleton is never mutated.

**Expectation:** Field permission matrix rejects mutation of 3 fields in the wrong role/status combinations. DO Number: fieldman_2 can fill if empty, rejected if already filled — enforced at the backend, not just UI.

**Task:**

1. In `src/modules/work-orders/update/update.matrix.ts`, remove `"order_date"` and `"has_travel_allowance"` from `EDITABLE_FIELDS.ongoing.fieldman_1`.
2. In `src/modules/work-orders/update/update.matrix.ts`, remove `"order_date"` from `EDITABLE_FIELDS.ready_to_process.fieldman_2`. Do **not** add `"delivery_order_number"` here — it is granted dynamically in step 3.
3. **DO Number Dynamic ACL** (in `src/modules/work-orders/update/update.validation.ts`): change `checkDisallowedFields` signature to accept `deliveryOrderNumber: string | null` (pass `currentWo.deliveryOrderNumber` from the call site inside `updateService` in `update.service.ts`, where `currentWo` is already in scope). Inside `checkDisallowedFields`, build a **local copy** from the `editableFields` param already passed in — `new Set(editableFields[status][actorRole])` (reuse the 4th param; avoids a new `EDITABLE_FIELDS` import into `update.validation.ts`) — per request, and conditionally `.add("delivery_order_number")` only if `actorRole === "fieldman_2" && status === "ready_to_process" && (!deliveryOrderNumber || deliveryOrderNumber.trim() === "")`. Check the payload (snake_case keys) against that local copy. **NEVER mutate the module-level `EDITABLE_FIELDS` Set directly** (an in-place `.add()` leaks the permission process-wide to every subsequent fieldman_2 request). `checkDisallowedFields` has exactly one caller (`updateService`), so the signature change is fully contained.
4. **DO Number Audit Log** needs **no new code** — verification only. The existing `delivery_order_number` diff tuple in `fieldsToLog` and the persist in `dbFields` inside `updateService` already capture/write `delivery_order_number` atomically inside the `db.transaction` (alongside `auditService.log`). Once the ACL admits the field, it flows through unchanged.
5. **Unit Tests** in `src/modules/work-orders/update/update.test.ts`:
   - The voucher-toggle test in `update.test.ts` is named `"invalidates voucher if travel allowance is toggled off"` and **already uses `actorRole: "super_admin"`** — no change needed (do not look for a `fieldman_1` variant of this test; it does not exist).
   - Add test: `fieldman_1` trying to edit `order_date` or `has_travel_allowance` in Ongoing status throws `DomainError("FORBIDDEN", 403)`.
   - Add test: `fieldman_2` trying to edit `order_date` in Ready to Process throws `DomainError("FORBIDDEN", 403)`.
   - Add test: `fieldman_2` setting `delivery_order_number` in Ready to Process succeeds when DO is empty/null. NOTE: the base fixture `BASE_WORK_ORDER` has `deliveryOrderNumber: "260006"` — add a fixture variant with `deliveryOrderNumber: null` so this path is actually exercised.
   - Add test: `fieldman_2` setting `delivery_order_number` in Ready to Process throws `DomainError("FORBIDDEN", 403)` when DO is already populated.
   - Add test: verify that granting dynamic DO permission does NOT mutate static `EDITABLE_FIELDS` across subsequent calls.
6. **This card is the sole owner of all `update.matrix.ts` and `update.test.ts` edits.** Its matrix change (remove `order_date` from `ongoing.fieldman_1` **and** `ready_to_process.fieldman_2`, plus `has_travel_allowance` from `ongoing.fieldman_1`) is a superset of BE-CR-08's, and its regression tests cover the fieldman `order_date` → 403 cases BE-CR-08 also called for. **Ship BE-CR-08 and BE-CR-09 in one PR** so `order_date` is removed once and the tests aren't duplicated; BE-CR-08 contributes only the date-lock (create-only wrapper schema + `todayJakarta()` helper).

</details>

<details>
<summary><b>BE-CR-10</b> — Read-Only UJ Tambahan</summary>

**Context:** `additional_travel_allowance_amount` is completely rejected by the authorization gate in all status and role combinations (absent from `EDITABLE_FIELDS`). However, `workOrderPatchSchema` in `work-orders.schema.ts` still defines the field, and unreachable mutation handling code (`handleAdditionalAllowanceUpdate` in `update-allowance-helper.ts`) remains in `update.service.ts`.

**Decision:** Locked completely from mutation via Update SPK; purely informational. Uang Jalan Tambahan is only created via the dedicated `POST /api/v1/work-orders/:id/additional-travel-allowance` endpoint.

**Co-ship guard (MANDATORY):** Ship this card in the **same PR** as `FE-CR-08` step 3. `WorkOrderPatch` is `z.infer<workOrderPatchSchema>`; the frontend `computePatch` writes `patch.additional_travel_allowance_amount` in `src/features/work-orders/edit/edit-spk-impl/edit-form-helpers.ts`. Removing this field from the schema deletes it from the type, so `type-check`/`build` fails on that assignment until `FE-CR-08` removes it. `BE-CR-10` must NOT merge to `dev` ahead of `FE-CR-08`.

**Task:**

1. In `src/modules/work-orders/work-orders.schema.ts`, remove `additional_travel_allowance_amount` from `workOrderPatchSchema` only. Leave the field intact in `workOrderListItemSchema` and `workOrderDetailSchema` (read/display shapes — the value stays informational).
2. In `src/modules/work-orders/update/update.service.ts`, remove the import of `handleAdditionalAllowanceUpdate` and the unreachable conditional block that invokes it, reducing file length below 300 lines (currently 302, already over cap). Keep `beforeState`/`afterState` — they remain consumed by the `checkLog` diff logic below the removed block.
3. Delete the dead file `src/modules/work-orders/update/update-allowance-helper.ts` (sole importer is the block removed in step 2).
4. In `src/modules/work-orders/update/update.test.ts`, assert rejection at the **service layer** (the `checkDisallowedFields` defense-in-depth gate) across all roles (`fieldman_1`, `fieldman_2`, `super_admin`) and statuses (`ongoing`, `ready_to_process`, `done`): calling `updateService` directly with a payload containing `additional_travel_allowance_amount` throws `DomainError("FORBIDDEN", ..., 403)`. Two constraints:
   - **Hoist the payload to a `const` variable** before passing it to `updateService`; do NOT use an inline object literal. Once the field leaves `UpdateWorkOrderRequest`, TypeScript excess-property checking rejects the disallowed key in a fresh literal, and an `as` cast is prohibited. A non-fresh `const` is assignable (all patch keys optional) and skips the excess-property check. The two existing tests here (Super Admin / done-status) use inline literals and MUST be refactored this way or the file won't compile.
   - **Do NOT assert 403 through the PATCH handler.** `updateWorkOrderRequestSchema.safeParse` (`.partial()`) silently strips the unknown key, so the handler returns `200` no-op, not `403`. The service-layer test is defense-in-depth; the handler-level production behavior is silent strip (which still satisfies "locked from mutation").

</details>

<details>
<summary><b>BE-CR-11</b> — Fix OrderType Prefix Leak on Print</summary>

**Context:** In `src/modules/documents/work-order-print/work-order-print.service.ts`, the SPK print service has fallback logic that concatenates `orderType + vehicleType + number` when `display_number` is empty (non-Done status). As a result, internal classification codes (`TO/TM/EXT/INT`) leak onto printed SPKs handed to drivers. Furthermore, in `src/features/work-orders/ongoing/ongoing-list-impl/list-table.tsx`, the Ongoing table uses `{item.display_number || item.work_order_number}` instead of referencing `item.work_order_number` directly like the Ready table.

**Decision:** Internal classification prefixes must never be printed or leaked to drivers. Always use raw `work_order_number` for print documents.

**Task:**

1. In `src/modules/documents/work-order-print/work-order-print.service.ts`:
   - Remove the fallback concatenation logic (`ot`, `vt`, and `${ot}.${vt}.${detail.workOrderNumber}`).
   - Set `const spkNumber = detail.workOrderNumber;` so that all SPK print documents strictly use the raw work order number (format `YYMMDD-XXXX`).
2. In `src/features/work-orders/ongoing/ongoing-list-impl/list-table.tsx`:
   - Replace `{item.display_number || item.work_order_number}` with `{item.work_order_number}` in both the `<TableLink>` and the plain-text branch of the No. SPK cell (currently gated on `fieldman_2 || super_admin`).
   - **DECISION — single final No. SPK expression:** the canonical Ongoing No. SPK expression for this release is `{item.work_order_number}` (never `display_number`, which is null on Ongoing). FE-CR-17, FE-CR-18, and FE-CR-21 must all adopt `{item.work_order_number}` with condition `fieldman_1 || fieldman_2 || super_admin` (cashier plain text).
   - **Merge Coordination:** `BE-CR-11`, `FE-CR-17`, `FE-CR-18`, and `FE-CR-21` all edit these same No. SPK cell lines. Settle the canonical expression above across all four before merging to `dev` to avoid conflicts and a stale `display_number` literal surviving.
3. In `src/modules/documents/work-order-print/work-order-print.test.ts`:
   - Update **all four** assertions expecting `TM.INT.260110-0017` in the rendered HTML output to expect `260110-0017` (the mock `workOrderNumber`). The four live in the four print render cases; the mock's `displayNumber: "TM.INT.260110-0017"` fixture may stay (it is simply no longer rendered).
   - Add, per render case, `expect(html).not.toContain("TM.INT")` verifying the classification prefix no longer leaks.

</details>

<details>
<summary><b>BE-CR-12</b> — SPK List Table Columns</summary>

**Context:** SPK list query `findWorkOrders` does not JOIN `drivers`, still returns `order_type` and legacy `completion_date` (via `workOrderVolumes`), and omits `completed_at`/`submitted_at`. The "SPK Date (Time)" column requires a timestamp source reflecting when `order_date` was created or updated (`order_date_set_at`), rather than the generic `updated_at`. **BE-CR-01 is the source of `submitted_at`** — it adds `submitted_at` to the list schema, the query select object (`work-order-list.queries.ts`), the repository row type (`WorkOrderSearchResultRow`), and the service mapping (`list.service.ts`). BE-CR-01 MUST be merged (or land earlier in the same PR) before this card's query/service edits; this card adds only `driver`, `completed_at`, and `order_date_set_at` on top of it and must NOT re-declare `submitted_at` in any of those files. **PRE-FLIGHT (verify before starting):** grep `submitted_at` in `work-order-list.queries.ts` and `workOrderListItemSchema`. As of this audit it is **absent** — BE-CR-01 has not yet landed. If it is still absent when you start, BE-CR-01 must land in this same PR **ahead of** these edits; otherwise every "do not re-declare `submitted_at`" guard below is inverted (the field is missing, not duplicated) and FE-CR-17's `item.submitted_at` read fails typecheck.

**Decision:** Add Driver JOIN to SPK list query. Drop `workOrderVolumes` JOIN. Expose `driver`, `completed_at`, and `submitted_at` in list schema. Remove `order_type` and legacy `completion_date` from list schema. Add additive column `order_date_set_at` to `work_orders` and serialize combined date+time for `order_date`. Also add a destination-location JOIN and expose `destination_location` for the Ongoing "Lokasi Tujuan" column.

**Expectation:** SPK list API returns `driver` (`{ id, name }`), `completed_at`, `submitted_at`, `destination_location` (`{ id, name }`), and serialized date+time for `order_date`. `order_type` and `completion_date` are removed.

**Task:**

**Prerequisite (do before step 1):** **BE-CR-01 must already be merged to `dev`** (or land first in this same PR, ahead of these edits). Confirm `submitted_at` is present in `workOrderListItemSchema` (`work-orders.schema.ts`), in the `findWorkOrders` select object **and** `WorkOrderSearchResultRow` (`work-order-list.queries.ts`), and mapped in `list.service.ts`. BE-CR-01 is an independent 0.3d card that adds exactly these. **Do not start until it is live** — every "do not re-declare `submitted_at`" guard below assumes BE-CR-01 has already added the field. If you start while `submitted_at` is still absent, the guards are inverted (the field is missing, not duplicated): in that case you must add `submitted_at` yourself in each file below, and FE-CR-17's `item.submitted_at` read will otherwise fail typecheck.

1. In `src/db/schema/work-orders.ts`, add additive column `orderDateSetAt: timestamp("order_date_set_at", { withTimezone: true })`. Generate additive migration (`bun run db:generate` after rebasing) with backfill: `UPDATE work_orders SET order_date_set_at = created_at WHERE order_date_set_at IS NULL;`. This is an additive nullable column that executes via `bun dist/db/migrate.js` during the standard container deployment sequence before serving traffic.
   - **Migration-number collision (verified):** the high-water mark is `0011_add_reporting_index` (added by Sprint 5), so this migration also targets **0012** — the same slot `DB-CR-01`/`DB-CR-03` contend for (`DB-CR-02` is cancelled and no longer claims a slot). Only one card generates per merge; the rest rebase + regenerate. **Land `DB-CR-01` first** (it carries hand-edited `pg_trgm` / `IF NOT EXISTS` SQL that a regenerate would wipe), then rebase this migration onto whatever high-water mark the DB-CR cards produce before running `db:generate` here. Do **not** let this card claim 0012 ahead of `DB-CR-01`.
2. In `src/modules/work-orders/create/create.service.ts`, set `orderDateSetAt: now` on SPK insert.
3. In `src/modules/work-orders/update/update.service.ts`, when `payload.order_date !== undefined && payload.order_date !== currentWo.orderDate`, set `dbFields.orderDateSetAt = now`. **MANDATORY SPLIT (verified: file is exactly 302 lines, already over the 300-line cap before this edit):** adding the `orderDateSetAt` branch here pushes it further over. You MUST first extract helper logic (move business validation routines to `update.validation.ts` or `update-helpers.ts`) so the file lands strictly under 300 lines — this is an architecture-law violation the verification gate/reviewer will reject, not a style preference.
4. In `src/modules/work-orders/work-orders-repository-impl/work-order-list.queries.ts`:
   - Import `drivers` from `@/db/schema`.
   - Add `.innerJoin(drivers, eq(workOrders.driverId, drivers.id))` in `findWorkOrders`.
   - Drop `.leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))` as `completion_date` is no longer sourced from volumes.
   - Update `WorkOrderSearchResultRow` and `select` object: add `driver: { id: drivers.id, name: drivers.name }`, `completed_at: workOrders.completedAt`, and `order_date_set_at: workOrders.orderDateSetAt`. Remove `order_type` and `completion_date`. **DO NOT add `submitted_at: workOrders.submittedAt` here** — BE-CR-01 already selects it in this same `select` object and types it on `WorkOrderSearchResultRow`; re-adding it produces a duplicate object key that fails the `noDuplicateObjectKeys` lint at the verification gate.
   - **Merge coordination with BE-CR-16:** BE-CR-16 removes `completion_date` (and the `workOrderVolumes` import + `.leftJoin`) from this **same** file and from `workOrderListItemSchema`. **Land BE-CR-12 before BE-CR-16** (BE-CR-16 depends on BE-CR-12). If BE-CR-16 lands first, treat its `completion_date` / `workOrderVolumes` removals as already applied here; if this card lands first, BE-CR-16's corresponding removal steps are expected no-ops — do **not** re-add the join to "fix" a missing edit.
5. In `src/modules/work-orders/work-orders.schema.ts`, update `workOrderListItemSchema`:
   - Add `driver: driverRefSchema`.
   - Add `completed_at: isoTimestamp.nullable()`.
   - Ensure `submitted_at: isoTimestamp.nullable()` is present (already added by **BE-CR-01**) — add only `driver` and `completed_at` here; do **not** re-declare `submitted_at` (a duplicate Zod object key fails the `noDuplicateObjectKeys` lint at the verification gate).
   - Remove `order_type` and `completion_date`. Note: `order_date` stays typed `isoDate` (a bare `z.string()`, no format check) but now carries a combined date+time value — downstream sort work (**BE-CR-13**) must not assume it is date-only.
   - **GUARD:** You MUST ship this backend change in the **same PR** as **FE-CR-17** to prevent TypeScript build failures.
6. In `src/modules/work-orders/list/list.service.ts`:
   - `stripDeletedSuffix` is **already imported** in `list.service.ts` (added by **BE-CR-06**, which also wraps `customer.code` and `plate_number` here) — reuse the existing import; do **not** re-add it or you produce a duplicate import that fails lint/type-check. Map `driver`: `{ id: row.driver?.id ?? "", name: stripDeletedSuffix(row.driver?.name) }`.
   - Map `completed_at` (`row.completed_at ? row.completed_at.toISOString() : null`). **DO NOT re-map `submitted_at`** — BE-CR-01 already adds the `submitted_at` mapping to the `rawItem` object in this service; re-adding it produces a duplicate object key that fails the `noDuplicateObjectKeys` lint.
   - Serialize `order_date` as an ISO timestamp string combining the date of `row.order_date` with the time of `row.order_date_set_at ?? row.created_at`. **TIMEZONE HAZARD (verified real):** `formatTime` in `src/lib/utils.ts` renders the hour via local `d.getHours()`, so a naive `` `${date}T${utcTime}Z` `` concat **will** shift the displayed hour by the UTC offset (data-correctness bug, not cosmetic). Combine using the same instant/offset as `order_date_set_at` so the local-time render matches the captured wall-clock. Add a test asserting the rendered hour matches the source timestamp's local hour.

   **Safety note (verified):** `workOrders.driverId` is `.notNull()`, so the `.innerJoin(drivers, …)` in step 4 will not drop rows from the list.
   - Remove `order_type` and `completion_date` from mapping.

7. In `src/modules/work-orders/list/list.schema.ts` and `src/modules/work-orders/list/list.test.ts`:
   - Update `MOCK_RESPONSE` to add `driver` and `completed_at: null`, remove `order_type` and `completion_date`, and format `order_date` as timestamp string. Ensure `submitted_at: null` is present, but do not add a second `submitted_at` key if BE-CR-01 already added it (a duplicate literal key fails the lint / typecheck).
   - Update `mockItem` fixture and assertions in `list.test.ts` to match the new schema so test suite passes.
8. **Destination location for the Ongoing "Lokasi Tujuan" column:** `destination_location_id` is a `.notNull()` FK on `work_orders` (verified), and the DETAIL query (`work-order.queries.ts`) already resolves it via an aliased self-join on `locations` — mirror that in the list query.
   - In `work-order-list.queries.ts`: `import { locations } from "@/db/schema";` and `import { alias } from "drizzle-orm/pg-core";`, add `const destinationLocation = alias(locations, "wo_list_destination_location");`, then `.innerJoin(destinationLocation, eq(workOrders.destinationLocationId, destinationLocation.id))` (`.notNull()` → drops no rows).
   - Add `destination_location: { id: destinationLocation.id, name: destinationLocation.name }` to the `select` object and to `WorkOrderSearchResultRow`.
   - In `work-orders.schema.ts`, add `destination_location` to `workOrderListItemSchema` reusing the existing `{ id, name }` ref shape (same pattern as `driver`/`customer` refs).
   - In `list.service.ts`, map `destination_location: { id: row.destination_location?.id ?? "", name: stripDeletedSuffix(row.destination_location?.name) }` (the `stripDeletedSuffix` import is already present from BE-CR-06 — see step 6; BE-CR-06 mandates the strip on location `name` at JOINs).
   - Update `MOCK_RESPONSE` (`list.schema.ts`) and `list.test.ts` fixtures.
   - **Consumed by FE-CR-17 (Ongoing "Lokasi Tujuan"); ship in the same PR.**
   </details>

<details>
<summary><b>BE-CR-13</b> — Table Sorting (Global)</summary>

**Context:** Master Data: sort is hardcoded across 8 entity query files (excluding `users`). Five Master Data list services (`customers`, `materials`, `drivers`, `locations`, `vehicles`) cache paginated results in Redis (`mdcache:<entity>:...`), so cache keys must include sorting parameters. SPK: sort whitelist only maps 3 columns in the query builder and validation accepts free strings. `master-data.repository.ts` already exceeds the 300-line cap and requires extracting `findLocations` (currently defined in that file and consumed by `locations-list.service.ts`) to get back under 300.

**Decision:** Sortable columns are an explicit per-entity whitelist matching the client spec — NOT "all columns". **Master Data (6 sortable entities):** Pelanggan (`code`, `name`, `inisial`), Pemasok (`code`, `name`, `inisial`), Barang/Jasa (`code`, `name`), Lokasi (`code`, `name`), Kendaraan (`plate_number`, `volume`), Sopir (`code`, `name`). **The Kategori column is NOT sortable** on Pelanggan/Pemasok/Barang-Jasa; **Uang Jalan (travel-allowance-rates): NO sorting** (excluded entirely); **Kategori entity & Users: no sort.** **SPK:** Ongoing → No. SPK + Tgl SPK (`order_date`); Ready → + Tgl Selesai (`submitted_at`); Done → + Tgl Selesai Input (`completed_at`). All other SPK columns (Nama Pelanggan, No. SJ, Nopol, Sopir, Tgl Diperbarui) are non-sortable and fall back to default at the backend. Secondary stable tie-breaker sort on primary key / code.

**Task:**

1. **Master Data Query Schemas & Handlers (6 sortable entities only):**
   - Add optional `sortBy` (enum whitelist, per-entity keys below) and `sortOrder` (`z.enum(["asc", "desc"]).optional()`) to these `<entity>-list.schema.ts` files ONLY:
     - `customers-list`: `["code", "name", "inisial"]`
     - `suppliers-list`: `["code", "name", "inisial"]`
     - `materials-list`: `["code", "name"]`
     - `locations-list`: `["code", "name"]`
     - `vehicles-list`: `["plate_number", "volume"]`
     - `drivers-list`: `["code", "name"]`
   - **Do NOT add sort params to** `travel-allowance-rates-list.schema.ts` (Uang Jalan — client: no sorting), `categories-list.schema.ts` (client did not request Kategori-entity sort), or `users` (excluded). `category` is deliberately absent from every whitelist above.
2. **Master Data Query Builders & Stable Sorting (5 impl files + `findLocations`):**
   - Edit `customers.queries.ts`, `suppliers.queries.ts`, `materials.queries.ts`, `vehicles.queries.ts`, `drivers.queries.ts` (in `master-data-repository-impl/`) and `findLocations`. **Do NOT touch `travel-allowance-rates.queries.ts`, `categories.queries.ts`, or `users.queries.ts`** (no sort).
   - Map whitelisted `sortBy` → Drizzle columns only: `code` → `<table>.code`, `name` → `<table>.name`, `inisial` → `<table>.inisial` (customers/suppliers), `plate_number` → `vehicles.plateNumber`, `volume` → `vehicles.volume`. **Do NOT map `category`, `supplier`, or the vehicle dimension columns (`length`/`width`/`height`)** — they are not sortable per the client.
   - For nullable columns (`inisial`, `volume`), `DESC` sort must specify `NULLS LAST` (`sql`${col} DESC NULLS LAST``) so nulls don't float to the top.
   - Apply a stable secondary sort: `.orderBy(primarySort, asc(table.code))` (vehicles has no `code` → use `asc(vehicles.plateNumber)`; fall back to `asc(table.id)`).
   - When `sortBy` is absent, keep today's hardcoded default order.
   - Move `findLocations` from `src/modules/master-data/master-data.repository.ts` into `src/modules/master-data/master-data-repository-impl/locations.queries.ts` to keep `master-data.repository.ts` under 300 lines. **CRITICAL: also add `findLocations` to the `export { ... } from "./master-data-repository-impl/locations.queries";` block in `master-data.repository.ts` to prevent breaking imports.** (BE-CR-04 also splits this file — coordinate the move once.)
3. **Master Data Cache Key Updates (CRITICAL):**
   - In the 5 caching services (`customers-list.service.ts`, `materials-list.service.ts`, `drivers-list.service.ts`, `locations-list.service.ts`, `vehicles-list.service.ts`), update `cacheKey` to include `${sortBy ?? ""}:${sortOrder ?? ""}` to prevent serving stale sort orders from Redis. (`travel-allowance-rates` and `suppliers` are not cached and/or gain no sort, so no cache-key change there.)
4. **SPK List Schema & Query Builder (4 sortable columns only):**
   - In `src/modules/work-orders/list/list.schema.ts`, upgrade the free-string `sort` to an explicit enum whitelist: `["work_order_number", "order_date", "submitted_at", "completed_at"]`. The app uses `sort` + `order` today (**not** `sortBy`/`sortOrder`) — keep those param names. Make both `.optional()` (drop the current `.default()`) and normalize in code: `const sortBy = query.sort ?? "created_at"; const sortOrder = query.order ?? "desc";`. Do **NOT** add relation columns (`customer_name`, `plate_number`, `driver_name`) or `delivery_note_number` / `updated_at` / `display_number` — the client marked them non-sortable.
   - **Backward-compat note:** the current schema is `sort: z.string().default("created_at")` and the query builder today maps `work_order_number`, `display_number`, `order_date` (else `createdAt`). Switching to an enum means a request carrying an **off-whitelist** `sort` (e.g. a stale `display_number` or `delivery_note_number`) now returns **400** instead of silently sorting by `created_at`. This is acceptable because FE-CR-18 only ever emits whitelisted values and both ship in the same monolithic batch release — but do not re-add `display_number` to the enum to preserve the old silent-fallback. Values that are _in_ the enum but disallowed for the current status fall back to `createdAt` at the query layer (see the **Per-status enforcement** bullet below), never a 400.
   - In `src/modules/work-orders/work-orders-repository-impl/work-order-list.queries.ts`:
     - Map `work_order_number` → `workOrders.workOrderNumber`, `order_date` → `workOrders.orderDate`, `submitted_at` → `workOrders.submittedAt` (BE-CR-01), `completed_at` → `workOrders.completedAt` (BE-CR-12). **No joined-column sort mapping is needed**, so this card no longer depends on BE-CR-12's driver JOIN _for sorting_ — it still lands after BE-CR-12 purely for merge-coupling on this file.
     - **Merge coupling:** `work-order-list.queries.ts` is also edited by BE-CR-01, BE-CR-06, BE-CR-12, BE-CR-16, BE-CR-17, and BE-CR-24. Rebase and land **after** BE-CR-12.
     - **Per-status enforcement:** Ongoing allows `{work_order_number, order_date}`; Ready adds `submitted_at`; Done allows `{work_order_number, order_date, submitted_at, completed_at}`. A `sort` value outside the current status's allowed set falls back to `workOrders.createdAt`.
     - Add stable tie-breaker: `.orderBy(primarySort, desc(workOrders.createdAt), asc(workOrders.id))`.
5. Update unit tests in `src/modules/work-orders/list/list.test.ts` and the 6 Master Data `*-list.test.ts` suites to verify whitelisted sorting, `NULLS LAST`, cache keys, per-status SPK enforcement, and that non-whitelisted columns fall back to the default sort.

</details>

<details>
<summary><b>BE-CR-14</b> — Audit Trail Adjustments — <b>CANCELLED</b></summary>

**Status: CANCELLED**: **the audit trail has no sort feature.** This card was entirely about adding server-side sort (`sortBy`/`sortOrder` on `auditListQuerySchema`, dynamic ORDER BY in `findAuditLogsForExport`, in-memory `.sort()` in `listService`), so there is nothing left to build.

**Do not implement.** No sort params on the query schema, no ORDER BY changes, no application-layer sort. The export endpoint's default `ORDER BY created_at DESC` is untouched (it was already the default — no change needed).

**On the `audit.repository.ts` split this card used to own:** it was only required because the sort additions (`asc` import + dynamic ORDER BY block) pushed the file over 300 lines. With sort gone, `audit.repository.ts` stays at its current 292 lines — under the cap — so **no split is forced by this card**. If the other cards that edit this file (BE-CR-01/06/16/17) collectively push it past 300, whichever card trips the limit performs the `refactor-large-file` extraction to `src/modules/audit/audit.queries.ts` (BE-CR-06 already documents this as its own fallback). Nothing rebases onto this card anymore.

</details>

<details>
<summary><b>BE-CR-15</b> — Bulk Delete Master Data</summary>

**Context:** Master Data currently only supports single-item deletion. Bulk deletion requires atomic batch processing across all 8 Master Data entities (`categories`, `customers`, `drivers`, `locations`, `materials`, `suppliers`, `travel-allowance-rates`, `vehicles`), while excluding `users`.

**Decision:** `POST /bulk-delete` endpoint in each Master Data module except `users`. Atomic process (single transaction) + audit log per entity.

**Task:**

1. Create a new `POST /bulk-delete` endpoint in each of the 8 Master Data modules under `src/modules/master-data/<entity>-bulk-delete/` (flat per-endpoint convention: `handler`/`service`/`schema`/`test`, reusing the shared `master-data-repository-impl/`; there is **no** `master-data.route.ts`) and expose via `src/app/api/v1/master-data/<entity>/bulk-delete/route.ts`.
2. Validate payload schema with `{ ids: z.array(z.string().uuid()).min(1) }` (or `z.string().min(1)`). Deduplicate incoming IDs before processing.
3. In the service, execute inside a single `db.transaction(async (tx) => ...)`:
   - For each ID, verify existence and active status (`isActive === true`) using the existing repository find query with `tx`. If any item is missing or inactive, throw `NotFoundError` to roll back the entire transaction.
   - Execute the existing repository soft-delete method with `tx` (which applies code/name uniqueness suffixing). **GUARD:** The existing `deleteX` functions in `master-data-repository-impl/*.queries.ts` hardcode `suffix = _d_${Date.now().toString(36)}` internally and do **not** accept a custom suffix argument. Update `deleteX(id: string, tx: Tx, customSuffix?: string)` signatures in `master-data-repository-impl/*.queries.ts` (or append `_${id.slice(0, 4)}` to `suffix` internally) so that per-row suffixes within a batch are guaranteed unique and do not fail unique DB indexes (`ux_categories_type_name`, `ux_drivers_code`/`_name`, `ux_suppliers_code`, `ux_customers_code`, `ux_vehicles_plate`, `ux_materials_code`, `ux_locations_code` — all **full** unique indexes, verified, so a soft-deleted name/code stays in the index and must not collide). The concrete collision this prevents is narrow but real (e.g. two same-`type` categories whose >50-char names truncate to the same prefix, soft-deleted in the same millisecond so `Date.now()` is identical); appending a per-row discriminator such as `_${id.slice(0, 4)}` closes it deterministically regardless of timing. Note `travel-allowance-rates` is the exception: `deleteTravelAllowanceRate(tx)` does **not** suffix (uses partial index `ux_tar_active_pair` on active rows only) — call it as-is.
   - Write an audit log entry for each deleted entity via `await auditService.log(tx, { ... })` inside the same transaction. Payload keys are camelCase and `module: "master_data"` is required: `{ userId, module: "master_data", entityType, entityId, action: "delete", beforeState, afterState, ipAddress }`.
4. Invalidate cache **after** the transaction resolves (fail-silent — a Redis error must never abort the commit) via the existing per-entity glob `invalidateCacheNamespace("mdcache:<entity>:*")`, exactly as every current `*-delete.service.ts` does. **BE-CR-03** cascade invalidation is an optional upgrade to adopt when that card lands; it does **not** block this card (there is no shared "namespace map" today).
5. Gate each endpoint with `withRbac(["super_admin"], ...)`.
6. Add unit tests in each endpoint test file verifying full batch deletion, atomic rollback on invalid ID, and audit logging.

</details>

<details>
<summary><b>BE-CR-16</b> — Drop SPK Completion Date</summary>

**Context:** The `completion_date` field is spread across 4 Zod schemas (+1 OpenAPI example), 3 query/repo files, 4 services, and the Audit Trail label map. Two writers exist: the INSERT in `process.service.ts` (`insertWorkOrderVolume`) and the UPDATE in `update-volume-helper.ts` (`handleVolumeUpdate`). The DB column is `date NOT NULL` without a default, dropped via Drizzle migration in **DB-CR-03**.

> **Sequencing note (BE-CR-12 overlaps this card):** The counts above describe the `main` baseline. **BE-CR-12 lands before this card** and already removes `completion_date` from `workOrderListItemSchema` **and** from `work-order-list.queries.ts` (the `WorkOrderSearchResultRow` field, the `findWorkOrders` select, and the `workOrderVolumes` `.leftJoin` + import). After BE-CR-12 merges, only **`types.ts` and `work-order.queries.ts`** remain as query/repo edits here; the `workOrderListItemSchema` (step 1) and `work-order-list.queries.ts` (step 2) removals are expected **no-ops** — verify they are already gone; do **not** re-add the join to "fix" a missing edit.

**Decision:** Completely removed — its function is replaced by automatic timestamps (`completed_at` / `submitted_at`).

**Task:** Clean up **all** references to `completion_date`/`completionDate` in Backend across **4 Zod schemas (+1 OpenAPI example), 3 query/repo files, 4 services, and 5 test files**:

1. **Zod schemas:**
   - `src/modules/work-orders/work-orders.schema.ts`: remove from `workOrderListItemSchema` (**no-op if BE-CR-12 landed first — already removed there; verify, do not re-add**), `volumeEmbedSchema`, and `workOrderPatchSchema`.
   - `src/modules/work-orders/process/process.schema.ts`: remove from `processWorkOrderRequestSchema` (**request** schema).
   - `src/modules/work-orders/list/list.schema.ts`: remove `completion_date: null` from OpenAPI response example (`MOCK_RESPONSE`).
2. **Queries and repository files:**
   - `src/modules/work-orders/work-orders-repository-impl/work-order-list.queries.ts`: remove `completion_date` from `WorkOrderSearchResultRow` type and `findWorkOrders` query select object. Also remove the now-redundant `workOrderVolumes` table import and `.leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))` from `findWorkOrders`. **No-op if BE-CR-12 landed first** — it drops the same `completion_date` select, `workOrderVolumes` import, and `.leftJoin` from this file (adding a driver `innerJoin` in their place). Verify they are already gone; do **not** re-add the join.
   - `src/modules/work-orders/work-orders-repository-impl/types.ts`: remove `completionDate` from `WorkOrderRepositoryRow.volume`.
   - `src/modules/work-orders/work-orders-repository-impl/work-order.queries.ts`: remove `completionDate` from `workOrderVolumes` select and return mapping in `findWorkOrderDetailById`. **CRITICAL GUARD:** In `findWorkOrderDetailById`, change the truthy guard `row.volume && row.volume.completionDate` to `row.volume && row.volume.volumeUnit`, otherwise `volume` will always evaluate to `null` in detail responses.
   - Note: `work-order-process.queries.ts` does **not** reference the column explicitly — its `insertWorkOrderVolume` and `updateWorkOrderVolume` take `typeof workOrderVolumes.$inferInsert` generically, so no edits are needed there.
3. **Services:**
   - `src/modules/work-orders/list/list.service.ts`: remove `completion_date: row.completion_date` from list mapper.
   - `src/modules/work-orders/detail/detail.service.ts`: remove `completion_date: vol.completionDate ?? ""` from detail mapper.
   - `src/modules/work-orders/update/update-volume-helper.ts`: remove from `VolumePayload`, `CurrentVolume`, `beforeState.volume`, `handleVolumeUpdate` comparison condition, and `updateWorkOrderVolume` call payload.
   - `src/modules/work-orders/process/process.service.ts`: remove `completionDate: volume.completion_date` from `insertWorkOrderVolume` call payload.
4. **Audit label map:** **Keep** the `completion_date` and `completionDate` entries in the audit `FIELD_LABEL_MAP` (`src/modules/audit/list/list.constants.ts`) — historical `audit_logs` rows still render through it.
5. **Tests:** Update the volume tests that carry the field:
   - `src/modules/work-orders/process/process.test.ts`: remove `completion_date` from `BASE_REQUEST` and `completionDate` from `mockVolumeInserted` assertion.
   - `src/modules/work-orders/detail/detail.service.test.ts`: remove `completionDate` from mock row volume and `completion_date` from expected response.
   - `src/modules/work-orders/detail/detail.handler.test.ts`: remove `completionDate` from mock row volume.
   - `src/modules/work-orders/list/list.test.ts`: remove `completion_date: null` from mock list row.
   - `src/modules/work-orders/update/update.test.ts`: remove `completionDate` from mock work order volume and `completion_date` from update payload.
   - **Do NOT touch** `src/modules/audit/list/list.test.ts`: it asserts the retained `FIELD_LABEL_MAP` (`"Tanggal Selesai"`) and must stay green alongside step 4.
6. **Backward compatibility & Monolithic Batch Release:**
   - Removing `completion_date` from the **request** schema (`process/process.schema.ts`) is backward-compatible for existing clients (`@/lib/zod` uses stock `zod` with no global `.strict()`, so a still-sent `completion_date` is stripped safely).
   - FE form/detail consumers are covered by **FE-CR-14**; Done-tab list column by **FE-CR-17**. All changes ship atomically in the single monolithic batch release (`CR-1.0.0`).
7. **Ordering & PR Pairing:**
   - **Same-PR coupling with DB-CR-03:** Removing `completionDate` from the Drizzle schema (`work-orders.ts`) and removing these query/service references are mutually dependent at `bun run type-check`. Land BE-CR-16's code **and** DB-CR-03 (`DROP COLUMN` migration) in the **same PR**.
   - Sequence work alongside or after **BE-CR-12** (which adds `completed_at` to the list schema).

</details>

<details>
<summary><b>BE-CR-17</b> — Manual Voucher Redemption</summary>

**Context:** No dedicated voucher code column in DB — vouchers use `id` (random UUID generated via PostgreSQL `gen_random_uuid()`) and `qrToken` (HMAC signed). The voucher number formatter function (`resolveVoucherNumber` in `src/lib/voucher-number.ts`) formats display labels as `V-<workOrderNumber>`. The `voucher_redemptions` table requires `qr_token_used` as `NOT NULL`.

**Decision:** 2 separate identities: "Voucher No." (display label, `VCH-<SPK number>`) vs "Voucher Code" (redeem credential, first 8 hex characters of `id` UUID).

**Transport contract (load-bearing — FE-CR-20 depends on this exact shape):** Both scan and redeem carry the credential on the existing `?t=` query param — a Voucher Code reuses the same param, no new param is added. The **service** disambiguates: `/^[0-9a-f]{8}$/i` → treat as manual Voucher Code, otherwise → treat as a QR token. Because of this, `scan.handler.ts` and `voucher-redeem.handler.ts` need no change (they already forward `t`); all new branching lives in the service layer. The scan-by-code response MUST return the full `voucher_id` UUID so the FE can redeem via `POST /vouchers/<full-uuid>/redeem?t=<code>` (redeem always locks by full id, never by prefix).

**Task:**

1. In `src/lib/voucher-number.ts` (`resolveVoucherNumber`), update the display prefix from `"V-"` to `"VCH-"` for both primary (`VCH-<workOrderNumber>`) and additional (`VCH-<workOrderNumber>-T<idx>`) vouchers. This propagates automatically to the SPK detail modal (`detail.service.ts` → `resolveVoucherNumber`) and the global redemptions list (`voucher-redemptions/list.service.ts`) — the only two non-test callers.
2. In `src/modules/documents/documents-repository-impl/voucher-redemptions.queries.ts`, update `params.q` prefix strip regex from `/^V-/i` to `/^(VCH|V)-/i` in both `findGlobalVoucherRedemptions` and `countAndSumGlobalVoucherRedemptions` so searching by either prefix or raw number finds the record.
3. Update physical print templates in both `src/modules/documents/voucher-print/voucher-print.service.ts` and `src/modules/documents/additional-voucher-print/additional-voucher-print.service.ts` to render the 8-character uppercase Voucher Code text (`activeVoucher.id.slice(0, 8).toUpperCase()`) on the printed receipt layout alongside the QR image.
4. In `src/modules/documents/voucher-scan/scan.service.ts` and `scan.schema.ts`, extend the scan/lookup logic to accept either a QR token or an 8-character Voucher Code (case-insensitive hex match against `vouchers.id`) so Cashiers can preview voucher details (driver, vehicle, amount) prior to payment.
   - **Branch before QR verify:** the current service calls `verifyQrToken(token)` first and throws `NotFoundError` on failure. Detect the 8-hex-char Voucher Code (`/^[0-9a-f]{8}$/i`) and route it down the code path BEFORE the QR branch, otherwise every code lookup 404s.
   - **New prefix-lookup query (collision guard lives here, not at redeem):** add a repository query in `documents-repository-impl/voucher-redeem.queries.ts` (e.g. `findActiveVouchersByCodePrefix(code)`) matching `left(id::text, 8) = lower(code) AND status = 'active'`. If it returns **more than one** row, reject (`ConflictError`) — this is the only place an 8-char prefix is ambiguous; redeem below already holds the full UUID. Return the single full `voucher_id` in the scan response for the FE to redeem with.
   - The manual-lookup path is itself a brute-force / info-disclosure surface (a guessed code previews driver/vehicle/amount). Apply the same Redis rate limit as step 7 to the manual-code branch of scan, keyed per cashier.
5. In `src/modules/documents/voucher-redeem/voucher-redeem.service.ts` and `voucher-redeem.schema.ts`:
   - Support manual redemption with Voucher Code in addition to QR token. The FE always supplies the **full** `voucher_id` in the path (obtained from the step-4 lookup), so redeem locks by full id — it never does a prefix search.
   - For manual code redemption: fetch under pessimistic row lock via `findVoucherByIdLocked` inside `db.transaction()`, then assert `code.toLowerCase() === lockedVoucher.id.slice(0, 8)`. (No prefix collision check here — that guard belongs to the step-4 lookup; redeeming by full id is already unambiguous.)
   - In `insertVoucherRedemption`, pass `qrTokenUsed: "MANUAL"` (or `"MANUAL:" + code.toUpperCase()`) to satisfy the `voucher_redemptions.qr_token_used NOT NULL` database constraint without requiring a schema migration.
6. In `src/modules/documents/voucher-redeem/voucher-redeem.service.ts`, record `redemption_method: "qr" | "manual"` in the audit log `afterState` payload.
7. Add Redis-backed rate limiting on manual redemption attempts (e.g. max 10 attempts per minute per cashier) to defend against brute-force code guessing. **Reuse the existing `enforceRateLimit` helper in `src/lib/rate-limit.ts`** (built on a `RateLimitCounter` with `incr`/`expire`, already fail-open on Redis outage, already used by the reporting and audit export handlers) — do not hand-roll a new limiter. Define a policy (e.g. max 10 attempts/minute per cashier) and call it on both the manual redeem and manual lookup paths. The limiter MUST **fail-open** (allow the attempt) when Redis is unreachable, consistent with the project's fail-silent cache invariant — never block a cashier's redemption on a Redis outage.
8. Update test assertions in `src/modules/documents/voucher-redemptions/list.test.ts` and `src/modules/work-orders/detail/detail.service.test.ts` to match `"VCH-..."` and add unit tests for manual code redemption, collision defense, and audit logging.

</details>

<details>
<summary><b>BE-CR-18</b> — Auto-Invalidate Vouchers on Done</summary>

**Context:** `process.service.ts` does not touch the voucher table when an SPK transitions to `done`. Active vouchers can still be redeemed at the cashier after the SPK is closed. The basic `invalidateVoucher` query exists in `work-orders.repository.ts`, but `process.service.ts` needs a locked query (`FOR UPDATE`) to fetch and invalidate active vouchers with individual audit logs.

**Decision:** All active vouchers (primary + additional) are automatically invalidated when SPK → Done.

**Task:**

1. In `src/modules/work-orders/work-orders-repository-impl/voucher.queries.ts` (and exported through `work-orders.repository.ts`), create `findActiveVouchersByWorkOrderId(workOrderId: string, tx: Tx)` that selects active vouchers for the SPK with `.for("update")` pessimistic locking.
2. In `src/modules/work-orders/process/process.service.ts`, within the existing `db.transaction(async (tx) => ...)` block:
   - Call `await findActiveVouchersByWorkOrderId(workOrderId, tx)`.
   - Iterate through active vouchers: call `await invalidateVoucher(v.id, tx)`.
   - Log an audit trail entry for each invalidated voucher via `await auditService.log(tx, { userId: actorId, module: "work_orders", entityType: "voucher", entityId: v.id, action: "update", beforeState: { id: v.id, status: "active" }, afterState: { id: v.id, status: "invalidated" }, ipAddress })`.
3. Already `redeemed` and previously `invalidated` vouchers are untouched. No cache invalidation needed (vouchers are not cached in Redis).
4. Update `src/modules/work-orders/process/process.test.ts` to test invalidation and audit logging of active vouchers upon successful Done transition. The existing mock `chain` does not yet support the new locked query, so extend it: (a) add a `for: () => Promise.resolve(result)` method to the object `where` returns (alongside `limit`/`returning`) so `.for("update")` resolves; (b) add a `lastTable === vouchers` branch inside `where` returning the mock active-voucher rows (it currently falls through to `mockAttachments`).

</details>

<details>
<summary><b>BE-CR-19</b> — Reprint Archive API</summary>

**Context:** Voucher UJ (primary) and Additional UJ are 2 completely separate backend modules (`src/modules/documents/voucher-print/` and `src/modules/documents/additional-voucher-print/`). Both current print templates unconditionally render a scannable SVG QR code without inspecting voucher status. When historical or redeemed vouchers are printed for archive purposes, the output currently looks identical to an active voucher.

**Decision:** Print capability remains accessible for redeemed and invalidated vouchers purely for archival purposes without database mutation. The rendered HTML/PDF receives a visible "ARSIP - SUDAH DICAIRKAN" (or "ARSIP - TIDAK BERLAKU") marker, while keeping the QR code and historical metadata intact. RBAC is strictly restricted to `fieldman_1` and `super_admin`. The regular reprint endpoints (`POST /documents/vouchers/:id/reprint` and `POST /documents/additional-vouchers/:id/reprint`), which enforce active status and mutate reprint counts, remain unchanged.

**Task:**

1. Create a shared HTML template utility in `src/modules/documents/voucher-print/voucher-html-template.ts`:
   - Accept parameters: `title`, `driverName`, `vehiclePlate`, `destinationName`, `amount`, `issuedAt`, `qrSvg`, `status: "active" | "invalidated" | "redeemed"`, and `voucherType: "primary" | "additional"`.
   - When `status !== "active"`, render a prominent archive watermark/badge (e.g. `<div class="archive-badge">ARSIP - SUDAH DICAIRKAN</div>` or `ARSIP - VOUCHER TIDAK BERLAKU`) with distinct styling in screen and print media CSS.
   - Deduplicate the CSS and table layout between primary and additional vouchers to ensure files stay under 250 lines.
2. Refactor `voucherPrintService` in `src/modules/documents/voucher-print/voucher-print.service.ts`:
   - Call the shared template utility passing `activeVoucher.status`.
   - Maintain read-only behavior with zero DB mutations.
3. Refactor `additionalVoucherPrintService` in `src/modules/documents/additional-voucher-print/additional-voucher-print.service.ts`:
   - Call the shared template utility passing `activeVoucher.status`.
   - Maintain read-only behavior with zero DB mutations.
4. Verify RBAC on `src/app/api/v1/documents/vouchers/[id]/route.ts` and `src/app/api/v1/documents/additional-vouchers/[id]/route.ts` continues to enforce `withRbac(["fieldman_1", "super_admin"])`.
5. Update unit tests in `voucher-print.test.ts` and `additional-voucher-print.test.ts` to assert that active vouchers render normal output and redeemed/invalidated vouchers include the archive marker. **Regression guard:** `voucher-print.handler.test.ts` (NOT listed above) already asserts `text.toContain("<!DOCTYPE html>")` and `text.toContain("VOUCHER UANG JALAN")` on a mocked `status: "active"` — preserve the exact `VOUCHER UANG JALAN` / `VOUCHER UANG JALAN TAMBAHAN` title text and the `<!DOCTYPE html>` prefix in the shared template so that untouched test keeps passing.

</details>

<details>
<summary><b>BE-CR-20</b> — Editable Code ID (Gap Filling)</summary>

**Context:** Customer/Supplier Code IDs are currently auto-generated only (`CUSTxxxx`/`SUPPxxxx`). The auto-generate mechanism reads the MAX numeric code from active records in the DB — deleted row codes are mutated with `_d_<timestamp>` suffixes, creating sequence gaps that cannot currently be patched. The `code` column has a unique index (`ux_customers_code`, `ux_suppliers_code`).

**Decision:** Add an optional Code ID input to Add & Edit forms for Customer and Supplier. Only allowed to patch gaps (input number < next running roller number). Rejects numbers >= next roller code or <= 0 with `ValidationError`.

**Task:**

1. In `src/modules/master-data/master-data.schema.ts`:
   - Add optional `code` field to `customerCreateSchema` with regex `/^CUST\d{4}$/i`, uppercase transformation, and empty-string preprocessing to `undefined`. Give the regex an explicit Bahasa message (e.g. `"Format Kode ID Pelanggan tidak valid (contoh: CUST0001)"`) — a bare `.regex()` renders the English default `"Invalid"`.
   - Add optional `code` field to `supplierCreateSchema` with regex `/^SUPP\d{4}$/i`, uppercase transformation, and empty-string preprocessing to `undefined`. Give the regex a Bahasa message (e.g. `"Format Kode ID Pemasok tidak valid (contoh: SUPP0001)"`).
   - `customerPatchSchema` and `supplierPatchSchema` inherit `code` automatically via `.partial()`. Endpoint request schemas (`customersCreateRequestSchema`, etc.) are literal aliases of these, so the field reaches the API contract for free.
   - **Shared-schema coupling:** these two schemas are ALSO the FE modal resolvers (`customer-modal.tsx` / `supplier-modal.tsx` do `const formSchema = customerCreateSchema`). Adding the regex here means the format IS validated client-side by `zodResolver` — this is why **FE-CR-15** cannot be "no client-side format validation". Keep the Bahasa messages so the FE surfaces readable errors. The empty-string→`undefined` preprocess also makes FE-CR-15's manual empty-string conversion redundant. `customers-import`/`suppliers-import` also `.safeParse` these schemas without `code`; optional field keeps import safe.
2. In `src/modules/master-data/master-data-repository-impl/`:
   - In `customers.queries.ts`: add `findCustomerByCode(code: string, tx?: QueryClient)` (filtering for active records `isActive: true`) and update `updateCustomer` parameter type to accept `code?: string`.
   - In `suppliers.queries.ts`: add `findSupplierByCode(code: string, tx?: QueryClient)` (filtering for active records `isActive: true`) and update `updateSupplier` parameter type to accept `code?: string`.
   - Re-export `findCustomerByCode` and add `findSupplierByCode` to the explicit named exports list in `master-data.repository.ts`.
3. In `src/modules/master-data/customers-create/customers-create.service.ts` & `src/modules/master-data/suppliers-create/suppliers-create.service.ts`:
   - If `payload.code` is provided:
     - Parse sequence number. Reject if `<= 0` with `ValidationError("Kode ID tidak valid")`.
     - Fetch `nextCode` from roller function (`getNextCustomerCode` / `getNextSupplierCode`), which returns a padded string (e.g. `"CUST0005"`). Parse its numeric portion with the same `/^CUST(\d{4})$/i` / `/^SUPP(\d{4})$/i` capture to get `nextNumber` before comparing. Reject with `ValidationError("Kode ID manual hanya boleh digunakan untuk mengisi nomor yang kosong di bawah urutan saat ini")` if `inputNumber >= nextNumber`. (Note: the `\d{4}` regex caps valid input at `9999`, matching the roller's existing 4-digit assumption.)
     - Check duplicate active code via `findCustomerByCode` / `findSupplierByCode`. Throw `ConflictError("DUPLICATE_CUSTOMER_CODE", "Kode Pelanggan sudah digunakan")` / `ConflictError("DUPLICATE_SUPPLIER_CODE", "Kode Pemasok sudah digunakan")` if active code exists.
     - Use `payload.code` for insert. **TOCTOU guard:** the `findCustomerByCode` check and insert are not atomic against concurrent gap-fills — catch the `ux_customers_code` / `ux_suppliers_code` unique-violation on insert and re-throw the same `DUPLICATE_CUSTOMER_CODE` / `DUPLICATE_SUPPLIER_CODE` `ConflictError` so a race returns 409, not a raw 500. (Deleted rows carry a `_d_<timestamp>` suffix, so a gap code never collides with a soft-deleted row.) **Verify the error shape first:** this stack uses `drizzle-orm/bun-sql` (`Bun.SQL`), NOT `pg` — the `pg`-style `err.code === "23505"` check does NOT apply and there is no existing precedent in `src/` to copy. Inspect the actual thrown error object (SQLSTATE and/or the constraint name it exposes) before writing the `catch`, otherwise the branch never matches and the race falls through to a 500. Non-blocking (the `findCustomerByCode` pre-check covers the normal case and the unique index still guarantees integrity), but the catch must match the real Bun.SQL error, not an assumed one.
   - If `payload.code` is omitted/undefined: auto-generate via roller function as before.
4. In `src/modules/master-data/customers-update/customers-update.service.ts` & `src/modules/master-data/suppliers-update/suppliers-update.service.ts`:
   - If `payload.code` is provided and different from `current.code`:
     - Validate number `> 0` and `< nextNumber` from roller function, parsing `nextCode` numerically as in step 3 (reject if `<= 0` or `>= nextNumber` with `ValidationError`).
     - Check duplicate active code (excluding current ID), and likewise catch the `ux_*_code` unique-violation on the update and re-throw the matching `DUPLICATE_*_CODE` `ConflictError`.
     - Set `updatePatch.code = upperCode` (or `patch.code = upperCode`), **and set `hasChanges = true`** — the service early-returns via `if (!hasChanges) return current`, which today is flipped only by the name/inisial/category branches; without setting it here a code-only edit is silently dropped (no update, no audit, stale 200). Record in audit log diff (`beforeState.code` and `afterState.code`). Widen the repo `updateCustomer` / `updateSupplier` patch type to include `code?: string` so `.set({...patch})` carries it and TS stays honest.
   - If `payload.code` matches `current.code` or is undefined, bypass roller and duplicate checks (no-op).
5. Ensure all mutations and `auditService.log` remain within the same `db.transaction()` and cache invalidation (`invalidateCacheNamespace`) runs fail-silently.
6. Update unit tests in `customers-create.test.ts`, `customers-update.test.ts`, `suppliers-create.test.ts`, and `suppliers-update.test.ts` to cover valid gap-filling codes, rejecting codes `>= nextNumber`, rejecting codes `<= 0`, catching duplicate active codes, and updating unchanged codes without errors.

</details>

<details>
<summary><b>BE-CR-21</b> — Generate PDF SPK</summary>

**Context:** Existing SPK and Voucher print endpoints only return raw HTML (`text/html`) for browser viewing. No PDF file generation mechanism exists in the backend. Production runs inside `oven/bun:1.3-slim` under non-root user `terral` with no headless browser or Chromium system dependencies (`libnss3`, `libgbm`, fontconfig). Spawning Chromium/Puppeteer in this container will fail at runtime. Additionally, `create.service.ts` currently hardcodes `primaryVoucherId: null` in its return payload despite creating the voucher in the database transaction, blocking frontend auto-download consumers.

**Decision:** Implement server-side PDF generation using a zero-system-dependency pure JS/TS library (such as `pdfkit` / `@types/pdfkit` or `pdf-lib`) compatible with the Bun slim runtime. Provide dedicated PDF endpoints separate from the HTML print flow. Enforce the `BE-CR-11` invariant (always use raw `work_order_number`, never leak `display_number` or `TO/TM/EXT/INT` prefixes). Fix `create.service.ts` to return the real `primaryVoucherId`.

**Task:**

1. Install a pure JS/TS PDF engine with zero OS/browser dependencies. **DO NOT** use Puppeteer, Playwright, or headless Chromium (incompatible with `oven/bun:1.3-slim`). **Prefer `pdf-lib`** (truly zero-dependency, no runtime `fs`/font loading). If you choose `pdfkit` (`bun add pdfkit` + `bun add -d @types/pdfkit`) instead, smoke-test it under `oven/bun:1.3-slim` first — it reads bundled AFM font-metric files from `node_modules` via `fs` at runtime, which must resolve under the non-root `terral` user.
2. Create dedicated endpoint folders following the module structure:
   - `src/modules/documents/work-order-pdf/`:
     - `work-order-pdf.service.ts`: generates A5 Portrait PDF stream for SPK (Copies 1 & 2) and optional embedded Voucher page. Uses raw `detail.workOrderNumber` for document header and title (satisfying **BE-CR-11**).
     - `work-order-pdf.handler.ts`: handles `GET /api/v1/documents/work-orders/:id/pdf`, returns `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="SPK-<work_order_number>-<Date>.pdf"`.
     - `work-order-pdf.schema.ts` & `work-order-pdf.test.ts`.
   - `src/modules/documents/voucher-pdf/`:
     - `voucher-pdf.service.ts`: generates A5 Landscape PDF stream with inline QR code for primary/additional vouchers. Extend `findWorkOrderPrintDetails` (`documents-repository-impl/voucher-print.queries.ts` — currently selects only `driverName`, `vehiclePlate`, `destinationName`) to also select `work_orders.work_order_number` and `order_date`, supplying `workOrderNumber` and `orderDate` for document labels and filename metadata. **QR must be raster PNG, not SVG:** the HTML flow uses `QRCode.toString({ type: "svg" })`, but neither `pdf-lib` nor `pdfkit` embeds raw SVG — render the QR via `QRCode.toBuffer(url, { type: "png" })` (or `toDataURL`) and embed with `embedPng`.
     - `voucher-pdf.handler.ts`: handles `GET /api/v1/documents/vouchers/:id/pdf`, returns `Content-Type: application/pdf` and `Content-Disposition: attachment; filename="Voucher-<work_order_number>-<Date>.pdf"`.
     - `voucher-pdf.schema.ts` & `voucher-pdf.test.ts`.
3. Register the new route handlers under `src/app/api/v1/documents/`:
   - `src/app/api/v1/documents/work-orders/[id]/pdf/route.ts` wrapped with `withRbac(["fieldman_1", "fieldman_2", "super_admin"])`.
   - `src/app/api/v1/documents/vouchers/[id]/pdf/route.ts` wrapped with `withRbac(["fieldman_1", "super_admin"])`.
4. Ensure non-2xx errors return standard JSON error envelopes (`application/json`) rather than corrupted binary responses (`withRbac` handles domain errors automatically).
5. Keep the existing HTML print handlers (`work-order-print`, `voucher-print`) and pages under `/print/*` completely intact.
6. In `src/modules/work-orders/create/create.service.ts`, fix the service return statement so that `primaryVoucherId: primaryVoucherId` is returned instead of the hardcoded `primaryVoucherId: null`. **Verified:** the `let primaryVoucherId` declaration and the `return {…}` are in the same `db.transaction` closure, and the voucher id is already assigned via `crypto.randomUUID()` when `allowanceAmount > 0` — so this is a safe in-scope one-liner. The HTTP contract already exposes the field (`create.schema.ts` `primary_voucher_id: z.string().uuid().nullable()` and `create.handler.ts` maps `primary_voucher_id: result.primaryVoucherId`), so **no schema/handler change is needed** — the service literal is the only bug. Leave the `create.schema.ts` MOCK/example `primary_voucher_id: null` as-is (doc example only). Update `src/modules/work-orders/create/create.service.test.ts` to assert that `result.primaryVoucherId` is a non-null UUID string when travel allowance is enabled (unblocking **FE-CR-23**).

</details>

<details>
<summary><b>BE-CR-22</b> — Fix Storage Probe Timeout</summary>

**Context:** The Docker container `terral-app` in production intermittently shows as **unhealthy**. The health endpoint (`GET /api/v1/health`) returns HTTP 503 because the `storage` service probe times out due to S3 latency jitter.

**Root Cause:** `storage.probe.ts` performs `S3Client.list()` wrapped in `withProbeTimeout()` which has a hard-coded **200ms** timeout (`src/lib/timeout.ts`). When S3 response latency exceeds 200ms (network jitter, cold connection), the probe throws → catch returns `{ status: "degraded" }` → `aggregate.handler.ts` returns **HTTP 503** → Docker healthcheck (`wget --spider`) fails → container marked **unhealthy**. S3 itself is not down — the dependency check shows `s3: "reachable"` because `checkS3()` in `probe.service.ts` has no timeout wrapper. Additionally, `probe.service.ts` defines a duplicate local `PROBE_TIMEOUT_MS = 200` for `checkDb()` and `checkRedis()`.

**Flow:** `S3 list() > 200ms → timeout → storage "degraded" → worst() = "degraded" → HTTP 503 → Docker unhealthy`

**Decision:** Raise `PROBE_TIMEOUT_MS` from 200ms to 500ms — enough headroom for network jitter, still fast enough to detect a genuinely down service while staying well within the 5s Docker healthcheck limit. Centralize `PROBE_TIMEOUT_MS` so `probe.service.ts` reuses it, and wrap `checkS3()` with it to keep dependency checks consistent.

**Scope note:** `withProbeTimeout` is the shared budget for **all six module probes** (`auth`, `audit`, `master-data`, `work-orders`, `documents`, `storage`), so raising the constant widens the timeout for every module probe, not storage alone — this is intended and consistent. All probes fan out via `Promise.all` (`aggregateHealthService` → `probeDb`/`probeRedis`/`probeS3`/`probeServices`, and `probeServices` → the 7 modules), so even an all-down worst case stays ~500ms wall-clock, far under the 5s Docker timeout. Separately, `checkS3()` is currently **unbounded** — a genuinely hung S3 would stall `aggregateHealthService`'s `Promise.all` and only fail via the 5s `wget` timeout; wrapping its `list()` in `withTimeout` caps it at 500ms, so this change is strictly more robust than the status quo.

**Task:**

1. In `src/lib/timeout.ts`, export `PROBE_TIMEOUT_MS = 500` and ensure `withProbeTimeout()` continues to use it.
2. In `src/modules/health/probe/probe.service.ts`:
   - Remove the local `const PROBE_TIMEOUT_MS = 200;`.
   - Import `PROBE_TIMEOUT_MS` from `@/lib/timeout`.
   - Use `PROBE_TIMEOUT_MS` for `checkDb()`, `checkRedis()`, and wrap `checkS3()`'s `client.list()` with `withTimeout(client.list(...), PROBE_TIMEOUT_MS, "S3 probe timed out")`.
3. Add unit tests for `withTimeout`, `withProbeTimeout`, and `PROBE_TIMEOUT_MS` in `src/lib/__tests__/timeout.test.ts`.
4. Verify test suite passes with `bun test src/modules/health/ src/lib/`.

**Files:**

- `src/lib/timeout.ts` — export `PROBE_TIMEOUT_MS = 500`
- `src/modules/health/probe/probe.service.ts` — import and consume `PROBE_TIMEOUT_MS` in `checkDb()`, `checkRedis()`, and `checkS3()`
- `src/lib/__tests__/timeout.test.ts` — new unit tests for timeout helpers and constants
- `src/modules/storage/storage.probe.ts` — S3 list probe (consumer via `withProbeTimeout`, no direct change needed)
- `src/modules/health/aggregate/aggregate.handler.ts` — returns 503 when status ≠ "ok" (consumer, no change needed)

</details>

<details>
<summary><b>BE-CR-23</b> — Column-Scoped Search (Tickbox)</summary>

**Context:** The client wants a per-column "search in which column(s)" tickbox for **Barang/Jasa (materials)**, **Kendaraan (vehicles)**, and **Data Uang Jalan (travel-allowance-rates)**, and full all-column search on **WO Ongoing/Ready**. Today (verified) no query accepts a column-select param — every list ORs a fixed column set, and the WO list search covers only 4 `work_orders` columns. Pelanggan/Pemasok already search all columns (no tickbox), and Lokasi/Sopir are single-scope (no tickbox) — those are BE-CR-04's column-scope corrections, not this card.

**Decision:** Layer an optional `searchColumns` param on top of BE-CR-04's tokenizer. When present, the tokenized OR-across-columns is narrowed to the selected columns; when absent, behaviour is unchanged (search-all default). Separately, WO Ongoing/Ready gains all-column tokenized search across the joined relation columns.

**Expectation:** On Materials/Vehicles/Uang-Jalan, ticking a subset of columns restricts matches to those columns. On WO Ongoing/Ready a query matches across No. SPK / No. SJ / Nama Pelanggan / Nopol / Sopir / Lokasi Tujuan (subject to the tickbox). Done tab search is unchanged.

**Task:**

1. In `src/modules/master-data/{materials-list,vehicles-list,travel-allowance-rates-list}/*.schema.ts`, add optional `searchColumns: z.array(z.enum([...entity column keys])).optional()`. Whitelist only the keys the client's table exposes (e.g. materials: `["code","name","category"]`; vehicles: `["plate_number","category","supplier","volume"]`; travel-allowance: `["origin_location","destination_location","category"]`). Reject unknown keys at the schema.
2. In the corresponding `*.queries.ts` tokenized predicates (built on BE-CR-04), when `searchColumns` is non-empty restrict each token's OR to the mapped selected columns; when empty/absent keep the full default column set. Never emit an empty `and()`/`or()`.
3. **WO Ongoing/Ready all-column search:** in `work-order-list.queries.ts` `findWorkOrders` + `countWorkOrders`, when `status !== "done"`, extend the tokenized OR to also cover `customers.name`, `replace(vehicles.plate_number, ' ', '')` (canonical BE-CR-04 predicate), `drivers.name` (BE-CR-12 JOIN), and `destination_location.name` (BE-CR-12 JOIN). Gate columns by an optional `searchColumns` param (keys `work_order_number`, `delivery_note_number`, `customer_name`, `plate_number`, `driver_name`, `destination_location`). Add the param to `list.schema.ts` and `FindWorkOrdersParams`. **Done tab: leave search limited to the 4 `work_orders` columns** (performance) — the Done relation filter is the Customer dropdown (FE-CR-22). **HARD GATE — BE-CR-12 must land first:** verified against current code, `findWorkOrders`/`countWorkOrders` join only `customers`, `vehicles`, `materials`, `workOrderVolumes`, and the voucher aliases — there is **no `drivers` JOIN and no `destination_location` alias today**. The `drivers.name` and `destination_location.name` predicates will not compile until BE-CR-12 adds those JOINs plus the `destination_location` self-alias of `locations`. If BE-CR-12 slips, ship only the master-data tickbox half (steps 1–2); do not attempt this WO relation-column search without the JOINs.
4. **Perf:** the new relation-column predicates rely on the DB-CR-01 GIN indexes (`customers.name`, `locations.name`, `drivers.name`, plate expression). Ship with DB-CR-01.
5. Update the three master-data `*-list.test.ts` and WO `list.test.ts`: assert column-restricted matches, all-columns default, and Done-tab scope unchanged.

**Depends on:** BE-CR-04 (tokenizer + column-scope), BE-CR-12 (driver + destination-location JOIN on the list query).

</details>

<details>
<summary><b>BE-CR-24</b> — WO Completion-Date Filters</summary>

**Context:** The WO list filter currently supports only an `order_date` range (`order_date_from`/`order_date_to`) on both `findWorkOrders` and `countWorkOrders` (verified). The client wants Ready to also filter by Tanggal Selesai and Done by Tanggal Selesai + Tanggal Selesai Input.

**Decision:** Add date-range params for the two completion timestamps: Tgl Selesai = `submitted_at` (fieldman-2 klik selesai), Tgl Selesai Input = `completed_at` (Section II → done). Ongoing keeps only `order_date`.

**Task:**

1. In `src/modules/work-orders/list/list.schema.ts`, add optional `submitted_from`, `submitted_to`, `completed_from`, `completed_to` (same `YYYY-MM-DD` regex as `order_date_from/to`).
2. In `work-order-list.queries.ts`, extend `FindWorkOrdersParams` and **both** `findWorkOrders` + `countWorkOrders` condition blocks with `gte`/`lte` on `workOrders.submittedAt` and `workOrders.completedAt`. **Do not reuse the `order_date` raw-string pattern** — `order_date` is a `date` column so a plain `YYYY-MM-DD` string compares correctly, but `submitted_at`/`completed_at` are `timestamptz`, and a raw string `lte` bound coerces to `00:00:00` and excludes the entire day. Wrap each bound as a `Date` with day boundaries matching the existing timestamptz filter in `documents-repository-impl/voucher-redemptions.queries.ts`: ``gte(col, new Date(`${from}T00:00:00.000Z`))`` and ``lte(col, new Date(`${to}T23:59:59.999Z`))`` (UTC day boundary — this is the codebase convention, not WIB). AND-combine with the existing filters. Edit both halves of the list/count pair or the paginated total desyncs.
3. No per-status server enforcement required (the FE surfaces the relevant filters per tab — FE-CR-25); the params are harmless if sent on any status.
4. Update `list.test.ts` for the new ranges. Note `list.test.ts` mocks `@/db/client` and tests `listService`, so it can only assert the params are forwarded — the `gte`/`lte` day-boundary SQL is not exercised by a real-DB test (there is no dedicated test for `work-order-list.queries.ts`).

**Depends on:** BE-CR-01 (`submitted_at`), BE-CR-12 (`completed_at`). Merge-coupled with the other `work-order-list.queries.ts` editors.

</details>

<details>
<summary><b>BE-CR-25</b> — Cashier Redemption Date-Type Filter</summary>

**Context:** The cashier "Riwayat Pencairan" query (`documents-repository-impl/voucher-redemptions.queries.ts`, `findGlobalVoucherRedemptions` + `countAndSumGlobalVoucherRedemptions`) hardcodes its `dateFrom`/`dateTo` range to `vouchers.redeemedAt` and orders by it (verified). The client wants a toggle to filter by either "Tanggal Cetak" or "Tanggal Pencairan". Verified: there is **no** `printed_at` column, but the history UI (`history-section.tsx`) already renders `vouchers.issued_at` as "Tanggal Cetak" and `vouchers.redeemed_at` as "Tanggal Pencairan" — so both timestamps exist and are the correct sources.

**Decision:** Add an optional `date_field` param (`"issued_at"` | `"redeemed_at"`, default `"redeemed_at"`) selecting which column the `dateFrom`/`dateTo` range applies to.

**Expectation:** "Tanggal Cetak" filters on `issued_at`; "Tanggal Pencairan" (default) filters on `redeemed_at`. Search (no voucher / diterima oleh) and the `status = "redeemed"` base filter are unchanged.

**Task:**

1. Add `date_field` to the redemption-list request schema in `list.schema.ts` (`z.enum(["issued_at","redeemed_at"]).default("redeemed_at")`).
2. **Thread `date_field` through the full handler→service→query chain** — the handler and service both map params by hand, so the value is dropped unless every layer is updated:
   - In `list.handler.ts`, read `const date_field = searchParams.get("date_field") || undefined;` and include `date_field` in the `voucherRedemptionsListRequestSchema.safeParse({...})` object (it sits next to the existing `q`/`date_from`/`date_to` reads).
   - In `list.service.ts`, destructure `date_field` from `params` and pass `dateField: date_field` to **both** `findGlobalVoucherRedemptions` and `countAndSumGlobalVoucherRedemptions` (alongside the existing `dateFrom`/`dateTo` mapping). Without this the schema default (`"redeemed_at"`) always wins and "Tanggal Cetak" silently no-ops.
3. In both query functions (`findGlobalVoucherRedemptions` + `countAndSumGlobalVoucherRedemptions`), add `dateField?: "issued_at" | "redeemed_at"` to the params type (treat null/undefined as `"redeemed_at"`) and apply `gte`/`lte` against `vouchers.issuedAt` or `vouchers.redeemedAt` per `dateField` (edit both the list and the count/summary blocks so the paginated total stays in sync). Leave `ORDER BY redeemedAt` as-is unless product asks otherwise.
4. Update the voucher-redemptions query tests for both branches, and assert the handler/service pass `date_field` through end-to-end.

**Note:** "Tanggal Cetak" = `issued_at` is an accepted proxy (voucher issue time); there is no dedicated print/reprint timestamp. Flag to PM if a true print timestamp is later required (needs a new column + write-path). **Independent** of the other cards.

</details>

<details>
<summary><b>BE-CR-26</b> — Distinguish Session-Revoked Error Code</summary>

**Context:** BE-CR-05 revokes a device's session by blacklisting its JTIs in Redis (`auth:blacklist:${jti}`) when the user logs in elsewhere. `authenticate()` (`src/middleware/auth.ts`) and `refresh.service.ts` both check that blacklist, but on a hit they throw the exact same `UnauthorizedError` (`code: "UNAUTHORIZED"`, message "Token tidak valid atau sudah kadaluarsa" / "Sesi tidak valid atau sudah berakhir") as every other 401 cause — expired JWT, malformed token, missing token, deleted user. There is no way for the client to tell "you were kicked because you logged in elsewhere" apart from "your token just expired naturally."

**Decision:** Blacklist entries written by `invalidateUserSessions` get a distinguishable reason, and both `authenticate()` and `refresh.service.ts` surface that reason as a new `SESSION_REVOKED` error code (still HTTP 401) instead of the generic `UNAUTHORIZED`.

**Expectation:** A request from a device that was kicked by a newer login receives `{ code: "SESSION_REVOKED" }` on its next 401, both from `authenticate()` and from `/auth/refresh`. Every other 401 cause (naturally expired JWT, malformed token, missing token, deleted user, admin force-logout, password change) keeps returning the existing `UNAUTHORIZED` code unchanged.

> **Guard — `invalidateUserSessions` is shared by four callers with different semantics.** Only `login.service.ts` (the single-session kick) means "logged in elsewhere". `users-force-logout`, `users-delete`, and `users-update` (password change) also call it. Marking the value inside the utility itself would emit `SESSION_REVOKED` for all four — which mislabels deleted/force-logged-out/password-reset users and **breaks this card's own Expectation** (the blacklist check precedes `findActiveUserById` in both `authenticate()` and `refresh.service.ts`, so a deleted user hits the blacklist branch first). Only the login-kick call site may write the revoked marker. Normal logout (`logout.service.ts`) writes `"1"` directly and correctly stays `UNAUTHORIZED`.

**Task:**

1. In `src/lib/user-session.ts`, add an optional `reason` parameter to `invalidateUserSessions(userId, reason = "1")` and write it as the blacklist entry's value. Pass the revoked marker (e.g. `"revoked"`) **only from `src/modules/auth/login/login.service.ts`**; leave `users-force-logout`, `users-delete`, and `users-update` on the default `"1"` so their 401s stay `UNAUTHORIZED`.
2. In `src/middleware/auth.ts`, at the existing `auth:blacklist:${claims.jti}` lookup, read the stored value; if it equals the revoked marker, throw the new `SESSION_REVOKED` error, otherwise throw the generic `UnauthorizedError`. No reordering needed — the blacklist check already runs before the deleted-user check, so the value comparison is what distinguishes the branch. Keep every other throw site (expired/malformed JWT, deleted user) unchanged.
3. Apply the same value-check in `refresh.service.ts`'s blacklist branch (also positioned before its `findActiveUserById` check), without touching its other failure branches (missing token, `verifyRefreshToken` throwing, deleted user).
4. Add the new code as a distinct error class or a `code` parameter on the existing `UnauthorizedError` in `src/lib/errors.ts` — do not change its HTTP status (still 401).
5. Update `docs/api-specs/02-authentication.md`: add a `SESSION_REVOKED` (401) row for `/auth/refresh`, and refine the existing `UNAUTHORIZED` row (currently "Cookie absent, expired, or blacklisted") so revocation-blacklist moves to the new code while normal-logout blacklist stays under `UNAUTHORIZED`.
6. Update `login.test.ts`, `refresh.test.ts`, and any middleware test that mocks the blacklist key: cover the revoked-marker branch (`SESSION_REVOKED`), a plain `"1"` blacklist branch (still `UNAUTHORIZED`), and confirm the non-login call sites do not write the revoked marker.

**Depends on:** BE-CR-05 (the blacklist mechanism this card reads from).

</details>

---

## Frontend (FE) Tasks

| Card ID      | PM Card Title                              | Task Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Owner | Difficulty | Est  |
| :----------- | :----------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---- | :--------- | :--- |
| **FE-CR-01** | **Silent Token Refresh**                   | Intercept 401s across all fetch variants in `api-client.ts` — trigger single-flight background refresh (`POST /auth/refresh`), update in-memory bearer token, and replay queued requests. Extract logic to `api-client-refresh.ts` to respect the 300-line law. Exclude `/auth/*` and replayed requests from re-refreshing (loop guard). On refresh failure, redirect to `/login?returnTo=...` and wire safe `returnTo` handling (sanitizing external protocols) in `login.presenter.ts` / `use-auth.tsx`.                                                                                                                                                                                                                                                                                                                                                                                                               | FE1   | 🔴 Major   | 1.5d |
| **FE-CR-02** | **Fix First-Keystroke Bug**                | Fix the state synchronization feedback loop in `autocomplete-field.tsx` (guard `initialLabel` / `value` effects against overwriting active user typing) and prevent SSR hydration keystroke wipes on search inputs via a mount-sync in the shared `input.tsx` (plus `"use client"` on `work-order-filter-bar.tsx`; `master-data-filter-bar.tsx` already has it). Ensure all first keystrokes are captured without delay across all search boxes and autocompletes.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-03** | **Sticky Table Header + Toolbar**          | The whole top zone freezes on scroll, not just the `<thead>` — the search input, date filters, and action buttons stay pinned too. Add `isSticky?: boolean` to `<Table>` (bounded internal scroll `max-h-[calc(100vh-var(--sticky-top))] overflow-auto`) and `<TableHeader>` (`sticky top-0 z-10 bg-gray-100 shadow-[0_1px_0_0_#e5e7eb]`) in `src/components/table.tsx`, and make the filter/toolbar bars (`master-data-filter-bar.tsx`, `work-order-filter-bar.tsx`) sticky below the already-sticky `PageHeader`. Enable on all 9 Master Data tables and 3 SPK list tables. Keep small modal/voucher tables as-is.                                                                                                                                                                                                                                                                                                     | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-04** | **Notification Bell Feature**              | Create a client-only notification module with React Context + `local-notifications.ts` persistence (SSR-safe, keyed per `user_id`, not Zustand). Connect to the UI shell in `topbar.tsx` (dynamic badge, unread styling, 5 recent items, "Tandai Semua Terbaca"). Create a concise helper to capture raw `details` on `InvalidImportDataError` across all 8 Master Data presenters without exceeding line limits. Build `<NotificationDetailModal>` to display error tables. Add cleanup on `logout()`.                                                                                                                                                                                                                                                                                                                                                                                                                  | FE1   | 🔴 Major   | 1.5d |
| **FE-CR-05** | **Clear Form & Draft Reset**               | Change the "Batal" button → "Clear" in the Create SPK form. Create a cleanup function that deletes **both** localStorage draft keys (form data + autocomplete labels) **and** resets the in-memory `draftLabels` state. Reset the form to defaults without navigation. Change visibility condition so the button stays visible even after draft is saved.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-06** | **Lock SPK Date (No Backdate)**            | Change label "Tanggal Order" → "Tanggal SPK" globally across all SPK forms and views (Create, Edit, Process, Detail, Lists, Print). Fix UTC date default in `create-work-order.presenter.ts` to use Asia/Jakarta (WIB) timezone, override stale dates on draft load, and set the input field to `readOnly` (not `disabled`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-07** | **Hide Kode ID Autocomplete**              | Enable the code-hiding prop on the autocomplete component for all 12 invocation points in Create SPK **and** Edit SPK forms (Customer, Origin/Destination Location, Material, Vehicle, Driver). Don't touch the Vehicle modal/Travel Allowance Rate modal which are already correct. No Backend changes needed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-08** | **Read-Only UJ Tambahan**                  | Remove the `{status === "done" && userRole === "super_admin"}` visibility wrapper in Edit SPK so UJ Tambahan is always displayed as read-only currency across all roles and statuses. Remove the dead `additional_travel_allowance_amount` patch assignment in `edit-form-helpers.ts` to satisfy BE-CR-10 schema cleanup. **Co-ship with BE-CR-10 (shared `WorkOrderPatch` build break).**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-09** | **Persist Section III Attachments**        | Move the attachment list display recovery function call to run for all SPK statuses, not just Done status. Bug is in a single wrong-scope condition in the Process SPK presenter. No Backend changes needed — files are already correctly stored on the server.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-10** | **Search Placeholder Fixes**               | Remove the `searchPlaceholder` prop override in `vehicles.view.tsx` and `travel-allowance-rates.view.tsx` — let it fallback to the default. Add a contextual placeholder prop in `work-order-filter-bar.tsx` per SPK tab. No Backend changes needed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-11** | **Sidebar Qty Badge**                      | Connect the Sidebar to the new Qty endpoint (**BE-CR-07**). Replace static Ongoing/Ready labels with dynamic counts (e.g., "Ongoing (12)", "Ready To Process (5)"). Add periodic polling interval + navigation refresh. Guard fetch against `cashier` role. Use local state + manual fetch pattern, not useSWR. **Depends on:** BE-CR-07.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-12** | **Audit Trail Adjustments**                | **Scope: no sort feature.** (1) Add 24h time to `formatTimestamp` (`toLocaleDateString`→`toLocaleString` + `hour`/`minute` 2-digit, `hour12:false`). (2) Remove the existing **client-side** sort entirely — delete `originalLogs`, the `sort` state, and `handleSort` from the model/presenter, drop the `onSort`/`sort` props, and replace **all 6** `<TableSortHead>` with plain `<TableHead>` (every column, not just Old/New Value). No server-side sort plumbing, no `sortBy`/`sortOrder` params. **No longer depends on BE-CR-14 (cancelled).**                                                                                                                                                                                                                                                                                                                                                                   | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-13** | **Fieldman ACL Permissions**               | Remove `order_date` + `has_travel_allowance` from `ONGOING_FIELDMAN_1` Set (keep `delivery_order_number`). Remove `order_date` from `READY_FIELDMAN_2` Set. DO Number for fieldman_2: clone the `getEditableFields` Set in the presenter's `useMemo` and add `delivery_order_number` only when empty (snake_case, nullable). Update stale `lockedReason` tooltip on the travel allowance field in `edit-right-column.tsx`. **Deploy ATOMICALLY with BE-CR-09** (bidirectionally breaking — AFTER is not safe). **Depends on:** BE-CR-09, BE-CR-08.                                                                                                                                                                                                                                                                                                                                                                       | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-14** | **SPK Section II & III UI**                | Remove Completion Date from Section II form (`section-two-volume-form.tsx`, `use-volume-form.ts`, `use-footer-actions.ts`, `process-spk.presenter.ts`) and Detail SPK (`section-two-volume-readonly.tsx`). Add red asterisk to mandatory attachment titles in Section III (`section-three-attachments.tsx` via `isRequired` on `CardLabel`). **Depends on:** BE-CR-16 (pair in dev), FE-CR-17 (Done list date replacement).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-15** | **Editable Code ID**                       | Add a new optional Code ID input to the Add & Edit forms for Customer and Supplier. Format is validated client-side via the shared BE-CR-20 schema resolver; only roller-sequence and duplicate checks are backend-only. Display those Backend errors near the field via `setError("code", ...)`. `code` reaches the API automatically (no api-layer change). **Depends on:** BE-CR-20.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-16** | **Bulk Delete Master Data**                | Create a reusable `FloatingActionBar` component. Add checkbox column and "Select All" to all 8 Master Data table components (located under `<feature>/<feature>-impl/`; uniform `colSpan` +1 on loading/empty states). Wire selection state in presenters (reset on page/filter change), connect Delete action to `DeleteConfirmModal` and **BE-CR-15** endpoint. Exclude `users.view.tsx`. **Depends on:** BE-CR-15.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | FE1   | 🔴 Major   | 1.0d |
| **FE-CR-17** | **SPK List Table Layout**                  | Restructure Ongoing (9 cols, `colSpan={9}` — adds **Lokasi Tujuan** + Sopir), Ready (9 cols, `colSpan={9}`), Done (10 cols, `colSpan={10}` — adds **Tanggal Selesai Input**). **Tgl Selesai = `submitted_at`** (fieldman-2 klik selesai), **Tgl Selesai Input = `completed_at`** (Section II → done): remap Done's Tgl Selesai from `completed_at`→`submitted_at` and add Tgl Selesai Input=`completed_at`. Remove Order Type & Material Name. Centralize `formatDateTime`. **Depends on:** BE-CR-12 (driver + `destination_location`), BE-CR-01 (`submitted_at`). **Same PR as BE-CR-12.**                                                                                                                                                                                                                                                                                                                              | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-18** | **Table Sorting (Global)**                 | **Wrap `TableSortHead` only on client-whitelisted columns.** Master Data (6 entities): Pelanggan/Pemasok (Kode ID, Nama, Inisial), Barang-Jasa (Kode ID, Nama), Lokasi (Kode, Lokasi Asal Tujuan), Kendaraan (Nopol, Volume), Sopir (Kode ID, Nama). Kategori column plain; **Uang Jalan & Users: no sort headers at all.** SPK Ongoing: No. SPK + Tgl SPK. Ready: + Tgl Selesai. Done: No. SPK + Tgl SPK + Tgl Selesai + Tgl Selesai Input (No. SJ NOT sortable). All other columns plain `<TableHead>`. 3-way toggle in presenters, reset `page`→1, forward `sort`/`order`. **Depends on:** FE-CR-17.                                                                                                                                                                                                                                                                                                                  | FE1   | 🔴 Major   | 1.0d |
| **FE-CR-19** | **Reprint Action Buttons**                 | Ongoing tab: separate the Cashier menu branch from Super Admin, remove Reprint from Cashier. Ready tab: build new Reprint menu (SPK/UJ/Additional UJ) for Fieldman 1 + Super Admin. Done tab: build new Reprint SPK for Super Admin only. Redeemed vouchers → connect to the archive endpoint (**BE-CR-19**). **Depends on:** BE-CR-19.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-20** | **Manual Voucher Redemption**              | In `redemption-history-modal.tsx`, replace `VCH-{truncateUuid(row.voucherId)}` (which leaks the sensitive 8-char Voucher Code) with `row.voucherNumber` (sourced from `vr.voucher_number` in `buildRedemptionRows`). In `scanner-section.tsx` and `voucher-redemption.presenter.ts`, add a "Kode Voucher" input form with search/redeem capability as a fallback — reuse the existing `?t=` transport (`scanVoucher(code)` then `redeemVoucher(scannedVoucher.id, code)`), store the code in the `qrToken` state, replicate `handleScan`'s busy-guards, and wipe the code on both redeem and cancel. Distinguish display labels: "Nomor Voucher" (safe to display) vs "Kode Voucher" (sensitive credential, cleared after submission). **Depends on:** BE-CR-17 (full-`voucher_id` lookup response + `t`-param code disambiguation).                                                                                     | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-21** | **Action Menu & Link**                     | Add an "Edit SPK" option in the Ready tab Action Menu for Super Admin only (don't attach to the fallback shared with Cashier — needs more specific role branching). Loosen the role requirement on the No. SPK link in Ongoing tab — add Fieldman 1, but Cashier remains excluded.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-22** | **Done Tab Customer Filter**               | **Customer-only.** Add a "Filter By: Pelanggan" AutocompleteField next to the Done tab search box (No. Polisi / Sopir options removed). Send `customer_id` FK UUID to the SPK list API. Combine with search box + date range. The 3-date filters (Tgl Selesai / Tgl Selesai Input) + tickbox are split out to **FE-CR-25**. **Soft dependency — can ship independently:** `customer_id` + the `q` search box are already live end-to-end today, so BE-CR-04 (tokenized search) only improves the existing search box and does not block this card.                                                                                                                                                                                                                                                                                                                                                                       | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-23** | **Auto-Download Print SPK**                | After successful SPK submission, fetch and auto-download SPK and Voucher PDFs via `apiFetchBlob`/`downloadBlob`. Guard voucher download on `primary_voucher_id` presence. Await downloads before navigating to Ongoing list. Extract download helpers to avoid 300-line limit. Filename: `SPK-<work_order_number>-<Date>.pdf`. Preserve manual Print flow. **Depends on:** BE-CR-21.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | FE1   | 🔴 Major   | 1.0d |
| **FE-CR-24** | **Column-Search Tickbox UI**               | Add a per-column "cari di kolom" tickbox control (multi-select checkboxes) to the search area for **Master Data: Barang/Jasa, Kendaraan, Uang Jalan** and **WO: Ongoing + Ready**. User can search 1 column, several, or all; selected keys are sent as `searchColumns` (BE-CR-23). Default = all columns checked. Pelanggan/Pemasok/Lokasi/Sopir have NO tickbox (single-scope search). **Depends on:** BE-CR-23.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-25** | **WO Multi-Date Filter UI (Tickbox)**      | Ready tab: add a Tgl Selesai (`submitted_at`) date filter alongside Tgl SPK, with a tickbox to pick which date column(s) to filter (combine or standalone). Done tab: add Tgl Selesai (`submitted_at`) and Tgl Selesai Input (`completed_at`) filters with the same 3-date tickbox (Tgl SPK / Tgl Selesai / Tgl Selesai Input). Wire the selected ranges to the `submitted_from/to` + `completed_from/to` params. Ongoing unchanged. **Depends on:** BE-CR-24.                                                                                                                                                                                                                                                                                                                                                                                                                                                           | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-26** | **Cashier Redemption Date-Type Filter UI** | In `history-section.tsx`, add a small dropdown next to the existing date range to choose the date basis — "Tanggal Cetak" (`issued_at`) vs "Tanggal Pencairan" (`redeemed_at`, default) — sending `date_field` to the API (BE-CR-25). Search box (no voucher / diterima oleh) already exists; tokenization is covered by BE-CR-04. **Depends on:** BE-CR-25.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-27** | **Remove List-Page Header Descriptions**   | Remove the descriptive subtitle paragraph under the page title on the **list** pages only: the 9 Master Data list tables + the 3 SPK list tables (Ongoing/Ready/Done). Master Data: delete the `description` prop from the `MasterDataPage` wrapper (`src/features/master-data/components/master-data-page.tsx`) and its `<p>`, then drop the `description={...}` string from all 9 master-data views (customers, suppliers, materials, vehicles, drivers, locations, categories, travel-allowance-rates, users). SPK: stop passing `description={...}` to `PageContent` in `ongoing-list.view.tsx`, `ready-list.view.tsx`, `done-list.view.tsx` — leave `PageContent`'s optional `description?` prop intact. **Ignore everything else** — do NOT touch SPK form pages (create/edit/add-allowance), modal subtitles, `delete-confirm-modal` copy, or the `redemption-history-modal.tsx` description. No Backend changes. | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-28** | **Session-Revoked Notice on Login**        | When silent refresh fails with the new `SESSION_REVOKED` code (BE-CR-26), redirect to `/login` with a `reason=session_revoked` query param instead of the current silent bounce — propagate the error code from `callRefreshEndpoint`/`executeRefresh` (`src/lib/api-client-refresh.ts`) up through `executeRequest` and into `redirectToLogin()`, appended alongside the existing `returnTo` param. In `login.presenter.ts`, read the `reason` search param on mount and show a distinct toast (e.g. "Akun Anda login di perangkat lain") instead of the default silent-expiry flow. Add cases to `api-client.test.ts` asserting the redirect URL carries `reason=session_revoked` only when the refresh response carries that code, and is absent for a plain `REFRESH_EXPIRED`/`UNAUTHORIZED` failure. **Depends on:** BE-CR-26.                                                                                      | FE1   | 🟢 Minor   | 0.5d |

**TOTAL FE: 28 Tasks — 17.3d (138.4 Hours)**

---

### Frontend Detail

<details>
<summary><b>FE-CR-01</b> — Silent Token Refresh</summary>

**Context:** JWT Access Token expires in 60 minutes. When it expires mid-form, the 401 handler hard redirects to login — form data is lost. The `/auth/refresh` endpoint already exists and is called on page load in `use-auth.tsx`, but is not connected to the 401 handler. The 3 fetch variants (`apiFetch`, `apiFetchText`, `apiFetchBlob`) in `src/lib/api-client.ts` do not share a common fetch/retry core, and `api-client.ts` is currently at 295/300 lines. Furthermore, `login.presenter.ts` and `use-auth.tsx` currently hardcode post-login destination to `/work-orders/ongoing` (or `/voucher-redemption`).

**Decision:** Critical UX bug — must be fixed immediately with Silent Token Refresh and graceful return-to navigation on session expiry.

**Expectation:** Any API request hitting 401 → automatic background refresh (1 call even with multiple concurrent failed requests) → replay all queued requests with the new bearer token. User is not interrupted. If refresh fails, redirect to login preserving `returnTo` page info, and on successful re-login, return user to their previous page.

**Task:**

1. **300-line law & Module Extraction:** Extract token refresh, single-flight deduplication, and replay logic into a helper module `src/lib/api-client-refresh.ts` (or `src/lib/api-client-core.ts`) to keep `src/lib/api-client.ts` well below the 250-line threshold.
2. **Single-Flight Refresh Queue:** In `api-client-refresh.ts`, maintain a module-level `refreshPromise: Promise<string | null> | null`. If multiple requests fail with 401 concurrently, only 1 call to `POST /api/v1/auth/refresh` is executed, and all concurrent callers await the same promise.
3. **In-Memory Token Sync & Request Replay:** Upon successful refresh:
   - Call `setAccessToken(newAccessToken)` to update the in-memory token value. (Critical: backend `authenticate()` in `src/middleware/auth.ts` prioritizes the `Authorization: Bearer` header over cookies; replaying without updating in-memory token causes repeated 401s).
   - Replay the original request with the new access token and return the result.
4. **Infinite Loop & Route Guards:**
   - Exclude the `/api/v1/auth/*` prefix (the real endpoints are `/auth/login`, `/auth/refresh`, `/auth/logout` — there is no `/auth/probe`) from auto-refresh triggers. Guard by prefix, not an enumerated allowlist. A 401 on `/auth/refresh` must never trigger a nested refresh.
   - Replayed requests must have a single-retry guard (`_retry: true`) so that persistent 401s (e.g. revoked account permissions) do not loop infinitely.
5. **Apply to All Fetch Variants:** Wire the 401 refresh-and-replay interceptor across all 3 functions: `apiFetch<T>`, `apiFetchText`, and `apiFetchBlob`.
6. **Return-To Redirect & Consumer Wiring:**
   - If refresh fails (or on 401 from `/auth/refresh` while on an authenticated page): clear token `setAccessToken(null)` and redirect to `/login?returnTo=${encodeURIComponent(currentPathWithQuery)}`.
   - In `src/features/auth/login.presenter.ts` and `src/hooks/use-auth.tsx`, read `returnTo` from query parameters (`useSearchParams` or URL search params) upon successful login.
   - **Security Guard:** Sanitize `returnTo` — verify it starts with `/` and NOT `//` or an external URL scheme (prevents Open Redirect vulnerabilities). Fallback to `/work-orders/ongoing` (or `/voucher-redemption` for cashier).
   - Ensure `src/app/(auth)/login/page.tsx` wraps the login view in a `<Suspense>` boundary if `useSearchParams()` is used, preventing Next.js client-side de-opt warnings.
7. **Unit Test Suite:** Add `src/lib/__tests__/api-client.test.ts` testing:
   - 3 concurrent requests hitting 401 trigger only 1 call to `/auth/refresh` and replay successfully.
   - In-memory bearer token is updated with the new token on success.
   - 401 on `/auth/refresh` or `/auth/login` does not trigger auto-refresh.
   - Refresh failure clears token and triggers redirect with sanitized `returnTo`.

</details>

<details>
<summary><b>FE-CR-02</b> — Fix First-Keystroke Bug</summary>

**Context:** Users experience lost first keystrokes across Autocomplete components and table search boxes. Pre-implementation audit identified two distinct root causes:

1. **Autocomplete Feedback Loop (`autocomplete-field.tsx`):** When the user types the first character, `onChange(null, null)` fires, prompting the parent to clear `draftLabels` or reset field value. The parent re-renders, causing `initialLabel` (or `value`) prop to change, which triggers `useEffect(() => setInputValue(initialLabel), [initialLabel])` and `useEffect(() => { if (value === "") setInputValue(""); }, [value])` to overwrite `inputValue` back to empty string.
2. **SSR Hydration Reconciliation (Search Filter Bars):** Next.js App Router renders `<input value="" />` on SSR. If a user types before React finishes client hydration, React mounts with controlled `searchQuery = ""` and resets the DOM input value to empty.

**Decision:** Fix the state synchronization in `AutocompleteField` and stabilize search inputs against hydration wipe.

**Task:**

1. **Fix Autocomplete Input Synchronization (`src/components/forms/autocomplete-field.tsx`):**
   - Add `"use client";` directive at the top of `autocomplete-field.tsx` and `use-autocomplete.ts`.
   - Maintain an `isFocusedRef = useRef(false)`:
     - In `onFocus`: set `isFocusedRef.current = true` and `setIsOpen(true)`.
     - In `onBlur`: check if `e.relatedTarget` is outside `wrapperRef.current`; if so, set `isFocusedRef.current = false` and `setIsOpen(false)`.
   - Guard `useEffect` for `initialLabel`: only sync `initialLabel` into `inputValue` on initial mount or when `initialLabel` changes from an external source while the input is NOT actively focused (`if (!isFocusedRef.current) setInputValue(initialLabel)`).
   - Guard the `useEffect` on `value === ""` with `if (value === "" && !isFocusedRef.current) setInputValue("")` (do not remove it, or form resets will break) so that typing a character (which emits `onChange(null, null)`) does not trigger a reactive wipe of `inputValue`.
   - Ensure selecting an item from the dropdown (`handleSelect`) continues to cleanly update `inputValue` and fire `onChange(item.id, item)`.
2. **Prevent SSR Hydration Keystroke Wipe on Search Inputs (`work-order-filter-bar.tsx` & `input.tsx`):**
   - Add `"use client";` directive to `work-order-filter-bar.tsx` and `input.tsx` (note: `master-data-filter-bar.tsx` already has `"use client"`). This only marks the module boundary; it does **not** by itself fix the hydration wipe — the mount-sync below is the behavioral fix.
   - **Ref-merging (required):** `Input` forwards `ref` straight to the DOM `<input>`, and RHF's `register(...)` supplies its own ref. To read the DOM `.value` on mount, keep an internal `useRef` and merge it with the forwarded `ref` via a callback ref (set both the internal ref and the forwarded ref, whether the forwarded ref is a function or an object ref). Do not replace the forwarded ref.
   - **Mount-sync mechanism (no `as`):** run a one-time `useEffect` on mount, guarded to controlled inputs only — skip when `props.value === undefined` (RHF `register(...)`/uncontrolled). If `props.value === ""` while the merged ref's `.value !== ""` (a keystroke landed pre-hydration), recover it by triggering React's own change path rather than fabricating a `ChangeEvent`: use the native value setter (`Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set`) to write the DOM value, then `ref.dispatchEvent(new Event("input", { bubbles: true }))` so React's synthetic `onChange` fires naturally. This avoids any hand-built synthetic event and any `as` cast, satisfying the type-safety rules.
   - Guard the effect so it runs exactly once and preserves `forwardRef` + React Hook Form `register(...)` uncontrolled compatibility.
3. **Verify All Consumers:**
   - Test typing immediately upon page load in Master Data search bar (e.g., `/master-data/customers`) and Work Orders filter bar (`/work-orders/ongoing`).
   - Test typing in Create SPK & Edit SPK autocomplete fields (Customer, Origin, Destination, Material, Vehicle, Driver) across all 16 instances in 7 files to ensure the first keystroke is never erased.
   - Verify that editing an existing SPK pre-populates labels correctly, clearing/selecting items functions properly, and form resets (FE-CR-05) clean state properly.
   </details>

<details>
<summary><b>FE-CR-03</b> — Sticky Table Header + Toolbar</summary>

**Context:** The `<Table>` component in `src/components/table.tsx` wraps `<table>` inside `<div className="overflow-x-auto overflow-y-visible">`. Standard CSS dictates that an `overflow-x: auto` container creates an isolated vertical clipping box (the `overflow-y: visible` computes to `auto` when the other axis is not `visible`), preventing internal sticky elements from sticking relative to the outer `<main>` scroll container. To support both horizontal scrolling and sticky table headers, `<Table>` must provide a bounded scroll height on its inner scroll wrapper so the `<thead>` sticks to the top of that bounded box. The page's `PageHeader` is already `sticky -top-px z-20` against the `<main>` scroll container. The search/filter/action controls, however, currently live in a non-sticky filter bar (`MasterDataFilterBar` in `master-data-page.tsx`; `work-order-filter-bar.tsx` in the 3 SPK list views) rendered inside `PageContent`, so today they scroll away.

**Decision:** The **entire top zone stays frozen while the table body scrolls**, not just the `<thead>`. The search input, date-range filters, and the import/export/create action buttons must remain pinned during scroll, directly below the `PageHeader`. Scope unchanged: Master Data (9 tables) and SPK (3 list tables) only. Small modal and voucher redemption history tables are left as-is.

**Task:**

1. In `src/components/table.tsx`:
   - Add optional `isSticky?: boolean` prop to `<Table>`. When `true`, apply a bounded height + scroll styling to the scroll wrapper so it becomes the single vertical scroll region for the rows. Reserve the frozen zone's height in the `max-h` calc — there is **no bounded height today** (the current wrapper is only `overflow-x-auto overflow-y-visible`), so introduce a `max-h-[calc(100vh-<offset>)]` where `<offset>` covers PageHeader + the now-sticky toolbar height. Drive it from a shared `--sticky-offset` CSS var so PageHeader + toolbar heights stay in sync rather than hardcoding a magic pixel value. Verify no second page-level scrollbar appears — the table's internal scroll must be the only vertical scroll on these pages.
   - Add optional `isSticky?: boolean` prop to `<TableHeader>`. When `true`, apply `sticky top-0 z-10 bg-gray-100 shadow-[0_1px_0_0_#e5e7eb]` to `<thead>`.
2. **Freeze the toolbar/filter zone (new):**
   - Master Data: wrap `MasterDataFilterBar` (in `src/features/master-data/components/master-data-page.tsx`) in a sticky container positioned directly below `PageHeader` — `sticky top-[HEADER_H] z-[15] bg-gray-50/... ` with a solid/backdrop background and a bottom border so rows don't bleed through. The leading description row + "Download Template" button block above it stays scrollable (not frozen) unless product asks otherwise.
   - SPK lists: make `src/features/work-orders/components/work-order-filter-bar.tsx` (shared by ongoing/ready/done) sticky the same way. This is the bar carrying `searchQuery`, `dateFrom`/`dateTo`, and the create button.
   - Keep the sticky offset consistent between the two bars via a shared constant/var so both align under the `PageHeader`.
3. **Z-index hierarchy:** Topbar (`z-30`), PageHeader (`z-20`), sticky filter/toolbar bar (`z-[15]`), TableHeader (`z-10`), Table rows (`z-0`). `TableActionMenu` uses `fixed z-50` with a capture-phase scroll listener, closing menus automatically during table scroll (the listener must fire on the table's internal scroll region, not just `window`).
4. Enable `isSticky={true}` on `<Table>` and `<TableHeader>` across all 9 Master Data tables:
   - `materials-table.tsx`, `vehicle-table.tsx`, `location-table.tsx`, `category-table.tsx`, `travel-allowance-rate-table.tsx`, `driver-table.tsx`, `supplier-table.tsx`, `customer-table.tsx`, `users-table.tsx`.
5. Enable `isSticky={true}` on `<Table>` and `<TableHeader>` across all 3 SPK list tables:
   - `ongoing-list-impl/list-table.tsx`, `ready-impl/list-table.tsx`, `done-list-impl/list-table.tsx`.
6. Leave small tables untouched (default `isSticky=false`): `voucher-redemption/components/history-section.tsx`, `detail-spk-impl/redemption-history-modal.tsx`, and `src/features/audit/trail/audit-trail.view.tsx`.
7. **Merge Coordination:** Note that `FE-CR-16` (Master Data bulk delete checkboxes), `FE-CR-17` (SPK list column restructure), and `FE-CR-18` (Table sorting) also edit these exact table header files, and `FE-CR-02` already touches `work-order-filter-bar.tsx`. Sequence this card early in `dev` or coordinate PR merges to avoid JSX merge conflicts.

</details>

<details>
<summary><b>FE-CR-04</b> — Notification Bell Feature</summary>

**Context:** The Bell icon in the topbar already exists visually in `src/components/app-shell/topbar.tsx` (static badge, placeholder dropdown "Belum ada notifikasi baru"). State `notifOpen`/`toggleNotif` already exists in `topbar.presenter.ts`. Currently, when Master Data bulk import fails (`InvalidImportDataError`), error details are only concatenated into a temporary toast message and lost once dismissed. 8 Master Data presenters (`materials`, `vehicles`, `locations`, `categories`, `travel-allowance-rates`, `drivers`, `suppliers`, `customers`) handle imports, and 5 of them are near the 260/300-line threshold.

**Decision:** Stored locally in browser `localStorage` keyed by `userId` (cleared on logout), real-time via React Context, max 3–5 items in dropdown. Unread status indicator + "Tandai Semua Terbaca". Clicking an import error notification opens a detail modal rendering the row-by-row error table.

**Task:**

1. **Notification Module & Context:**
   - Create `src/lib/local-notifications.ts` following the `local-draft.ts` pattern (`readNotifications`, `saveNotifications`, `clearAllNotificationsFor(userId)`, `terral:notifications:<userId>` key prefix, `try/catch` quota protection, `typeof window === "undefined"` guard). Cap persisted items to the newest 50 entries in `saveNotifications` to prevent unbounded `localStorage` growth. Add unit test `src/lib/__tests__/local-notifications.test.ts`.
   - Create `src/contexts/notification-context.tsx` and hook `useNotifications()`. Wrap in React Context + reducer (not Zustand).
   - Schema: `{ id: string; title: string; body: string; details?: Array<{ row?: number; field?: string; key?: string; message: string }>; type: "import_error" | "info" | "warning"; createdAt: string; isRead: boolean }`.
   - Ensure SSR-safe hydration & account switching: initialize state as empty `[]`, sync from `localStorage` in `useEffect` once `user?.id` is resolved; reset/reload state if `user?.id` changes. Mount `NotificationProvider` inside `AuthProvider` in `src/app/layout.tsx`.

2. **Connect UI Shell in Topbar & Relative Time:**
   - Add `formatRelativeTime(isoStr: string): string` to `src/lib/utils.ts` (with unit tests in `src/lib/__tests__/utils.test.ts`) returning Indonesian relative timestamps ("Baru saja", "5 mnt lalu", "1 jam lalu", "Kemarin", etc.).
   - In `topbar.presenter.ts` / `topbar.tsx`, replace static red dot with dynamic unread indicator (`unreadCount > 0`).
   - Extract subcomponents (e.g. `notification-dropdown.tsx` and `notification-detail-modal.tsx`) to keep `topbar.tsx` well under the 300-line limit. Display up to 5 recent notifications showing Title, Body, relative time (`formatRelativeTime`), and visual unread accent.
   - Add "Tandai Semua Terbaca" button in dropdown header (`markAllAsRead()`).
   - On item click: invoke `markAsRead(item.id)`. If `details` exists, open `NotificationDetailModal`.

3. **Master Data Import Integration (All 8 Modules):**
   - Create a lightweight helper `notifyImportError(addNotification, moduleName, rawDetails)` in `src/lib/excel-helpers.ts` (or `src/lib/notification-helpers.ts`) with type guard narrowing on `rawDetails: unknown` to respect TypeScript strictness without `as`/`any`. Pass `result.error.details` in as `unknown`, not its declared type: `ApiFailure.details` is typed `ReadonlyArray<{ field; message }>` in `api-client.ts` and omits the `row`/`key` fields the modal needs, but the backend import services emit `{ row, key, field?, message }` at runtime — the helper's guard re-narrows to recover `row`/`key` (mirror the existing guard in `formatImportValidationError`).
   - Wire `notifyImportError` inside `handleImport` when `result.error.code === "INVALID_IMPORT_DATA"` across all 8 Master Data presenters (`materials`, `vehicles`, `locations`, `categories`, `travel-allowance-rates`, `drivers`, `suppliers`, `customers`) without adding more than 1–2 lines per file.

4. **Error Detail Modal Component:**
   - Build `<NotificationDetailModal>` rendering error rows in a structured table: No. Baris (`row`), Kolom/Field (`field`/`key`), and Pesan Kesalahan (`message`). Ensure proper modal z-index (`z-50`) and backdrop dismissal.

5. **Logout Cleanup & Merge Safety:**
   - In `src/hooks/use-auth.tsx`, invoke `clearAllNotificationsFor(user.id)` inside `logout()`, alongside `clearAllDraftsFor(user.id)`. (Coordinate merge with `FE-CR-01`).
   </details>

<details>
<summary><b>FE-CR-05</b> — Clear Form & Draft Reset</summary>

**Context:** The "Batal" button in the Create SPK form only navigates back, doesn't clear the draft. The button disappears after the draft is saved. Drafts are stored in 2 separate localStorage keys (form data + autocomplete labels).

**Decision:** Button changed to "Clear" — clears form + draft, user stays on the Create SPK page.

**Task:**

1. Create a new `handleClear` cleanup function in the presenter that deletes **both** localStorage keys via `clearDraft(draftKey)` + `clearDraft(labelsDraftKey)` (follow the cleanup pattern in `handleSend`, which already deletes both). In the same function, reset the in-memory autocomplete-labels state with `setDraftLabels({})` — otherwise a subsequent Simpan re-persists stale labels for fields the user didn't re-touch, and those ghost labels reappear on reload.
2. Reset the entire form to empty defaults with `form.reset(defaultFallback)` (the same object already feeding `useForm` defaults). The visible autocomplete inputs clear on their own via the existing `value === ""` effect in `AutocompleteField` once the fields are emptied, so no per-field label plumbing is needed here.
3. Reset the "has been saved" status (`setSavedOnce(false)`) — without navigation. Note this is defensive: the presenter's `form.watch` subscription already flips `savedOnce` false when `form.reset()` fires; the explicit reset just makes intent obvious.
4. Change label "Batal" → "Clear" in `spk-action-buttons.tsx`, and wire it to `handleClear` via a new `onClear` prop threaded presenter → view → `SpkActionButtons`. Keep the existing `handleBack` / `onBack` / `useRouter` path — it still backs the `sentOnce` "Kembali" button, so nothing becomes dead code.
5. Change visibility condition from `{!sentOnce && !savedOnce && (...)}` to `{!sentOnce && (...)}`: remain visible even after draft is saved, hide only after SPK is successfully submitted.
6. Scope: Create SPK form only — Edit SPK has its own separate action button component.

**Coordination Note:** `FE-CR-06` also edits `create-work-order.presenter.ts` (rewrites the `order_date` default to Asia/Jakarta WIB and overwrites it on `readDraft`). Coordinate merges on `dev`; once `FE-CR-06` lands, ensure this card's `handleClear` reset adopts the WIB default so Clear doesn't reintroduce the UTC-backdate bug.

</details>

<details>
<summary><b>FE-CR-06</b> — Lock SPK Date (No Backdate)</summary>

**Context:** The application currently labels the SPK date as "Tanggal Order" across all views. Additionally, the Create SPK form allows users to select arbitrary dates, defaulting to UTC `toISOString()`, which produces yesterday's date between 00:00 and 07:00 WIB.

**Decision:** Change the label to "Tanggal SPK" globally across all SPK forms, lists, details, and print views. In Create SPK, the date is locked to today WIB and made readOnly.

**Task:**

1. In `src/features/work-orders/create/create-work-order.presenter.ts`, compute default `order_date` using Asia/Jakarta timezone (`new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date())`).
2. When loading local draft values via `readDraft()`, ensure `order_date` is always overwritten with today WIB to avoid locking the user to stale dates from previous days.
3. Replace all occurrences of `"Tanggal Order"` with `"Tanggal SPK"` globally. This includes:
   - Create SPK (`create-work-order-impl/left-column.tsx`)
   - Edit SPK (`edit-spk-impl/edit-left-column.tsx`)
   - Add Travel Allowance (`add-allowance.view.tsx`)
   - Process SPK (`process-spk-impl/section-one-data-grid.tsx`)
   - SPK Lists (`done`, `ongoing`, `ready` list tables)
   - Filter Bar (`work-order-filter-bar.tsx`)
   - Audit Log labels (`audit/list/list.constants.ts`)
   - SPK Print template (`work-order-print.service.ts` in backend)
4. Set the `<Input>` component in Create SPK to `readOnly={true}` with styling (`bg-gray-100 cursor-not-allowed text-gray-600 pointer-events-none`) to prevent calendar popup activation while keeping the field registered in React Hook Form.

</details>

<details>
<summary><b>FE-CR-07</b> — Hide Kode ID Autocomplete</summary>

**Context:** The shared autocomplete component already has a prop to hide codes. Vehicle/Travel Allowance Rate modals already use it. 12 invocation points across 4 SPK form files don't.

**Decision:** All autocompletes in SPK forms have their Code IDs hidden, users can still search by code.

**Task:** Enable the code-hiding prop on **all** 12 invocation points: Create SPK (6 points) + Edit SPK (6 points) — Customer, Origin/Destination Location, Material, Vehicle, Driver in both forms. Don't touch the Vehicle modal (Supplier field) and Travel Allowance Rate modal (Location field) — already correct.

**Coordination Note:** `FE-CR-06` also touches `left-column.tsx` / `edit-left-column.tsx`, and `FE-CR-08` touches `edit-right-column.tsx`; coordinate merges on `dev`.

</details>

<details>
<summary><b>FE-CR-08</b> — Read-Only UJ Tambahan</summary>

**Context:** The Additional Travel Allowance nominal field in the Edit SPK form is currently hidden behind `{status === "done" && userRole === "super_admin"}`. The data is already computed and returned by the Detail SPK endpoint (`additional_travel_allowance_amount`) and seeded into form defaults by `buildFormDefaults`.

**Decision:** Shown for all roles and statuses in Edit SPK as read-only information.

**Co-ship guard (MANDATORY):** Land step 3 in the **same PR** as `BE-CR-10`. Step 3 removes the `computePatch` assignment that `BE-CR-10`'s `workOrderPatchSchema` removal would otherwise orphan (a build break in `edit-form-helpers.ts`). This card alone is buildable, but if `BE-CR-10` merges to `dev` first without it, `dev` `type-check`/`build` stays red until this lands — so do not let `BE-CR-10` merge ahead of this.

**Task:**

1. In `src/features/work-orders/edit/edit-spk-impl/edit-right-column.tsx`, remove the conditional wrapper `{status === "done" && userRole === "super_admin" && (...)}` so the field is always rendered. **Merge coordination:** `FE-CR-06` also edits this file (the `has_travel_allowance` `lockedReason` copy); coordinate merges on `dev`.
2. Keep `<EditableField canEdit={false} lockedReason="Uang Jalan Tambahan bersifat read-only">` and render the input as `type="text"`, `readOnly`, and `disabled`, displaying the currency-formatted amount (e.g. `Rp ${(field.value ?? 0).toLocaleString("id-ID")}` or `"Rp 0"`).
3. In `src/features/work-orders/edit/edit-spk-impl/edit-form-helpers.ts`, remove the `additional_travel_allowance_amount` diff check and assignment inside `computePatch` to align with the `WorkOrderPatch` type update in BE-CR-10. Leave the field in the local form-state type and `buildFormDefaults` seeding intact — it still feeds the read-only display in step 2.

</details>

<details>
<summary><b>FE-CR-09</b> — Persist Section III Attachments</summary>

**Context:** Files uploaded in Section III are already correctly stored permanently on the server and database as soon as they're selected (via `processSpkApi.uploadAttachment`). The bug is in `src/features/work-orders/process/process-spk.presenter.ts`: the `resetAttachments(result.data.attachments)` call in `fetchDetail` is currently placed inside `if (result.data.status === "done")`, so for `ready_to_process` (and other non-done statuses), the UI fails to initialize the existing attachments.

**Decision:** Uploaded attachments are recovered and displayed regardless of SPK status.

**Task:**

1. In `src/features/work-orders/process/process-spk.presenter.ts` inside `fetchDetail`:
   - Move the `if (result.data.attachments.length > 0) { resetAttachments(result.data.attachments); }` call (note: current code has no `result.data.attachments &&` null-guard — `attachments` is a non-nullable `z.array(...)`, so none is needed) outside the `result.data.status === "done"` conditional block so that it executes unconditionally whenever `result.ok` returns work order detail.
2. Verify that on reloading a `ready_to_process` SPK with uploaded Section III files, mandatory and optional attachment cards immediately display their uploaded filenames and state.
3. No backend changes needed.
4. **Coordination Note:** `FE-CR-14` also edits `fetchDetail` in this same file (removing `completion_date` from the `volumeForm.form.reset(...)` block inside the `done` branch); both cards are FE1 and land on `dev`, so coordinate the merge.

</details>

<details>
<summary><b>FE-CR-10</b> — Search Placeholder Fixes</summary>

**Context:** In Master Data, `vehicles.view.tsx` and `travel-allowance-rates.view.tsx` are the only two views overriding `searchPlaceholder` with custom text ("Cari nopol, Kategori, atau Nama Pemasok", "Cari Lokasi Asal, Tujuan, atau Kategori Kendaraan..."), whereas all other 7 Master Data views fall back to the standard `"Cari di sini..."`. In SPK, `work-order-filter-bar.tsx` hardcodes `placeholder="Cari No. SPK, DO, atau Surat Jalan"`, which is misleading on the Ongoing and Ready tabs where DO numbers and Surat Jalan may not yet exist.

**Decision:** Master Data placeholders fallback to the default `"Cari di sini..."`. SPK search placeholder is parameterized contextually per tab.

**Task:**

1. In `src/features/master-data/vehicles/vehicles.view.tsx` and `src/features/master-data/travel-allowance-rates/travel-allowance-rates.view.tsx`: remove the `searchPlaceholder` prop override so they cleanly fall back to the default `"Cari di sini..."` from `master-data-filter-bar.tsx`.
2. In `src/features/work-orders/components/work-order-filter-bar.tsx`:
   - Add optional `placeholder?: string` prop to `FilterBarProps` (defaulting to `"Cari data SPK..."`).
   - Bind `placeholder` prop to the search `<Input>`.
3. In `src/features/work-orders/ongoing/ongoing-list.view.tsx` and `src/features/work-orders/ready/ready-list.view.tsx`: rely on the default `"Cari data SPK..."` (or pass it explicitly).
4. In `src/features/work-orders/done/done-list.view.tsx`: pass `placeholder="Cari No. SPK, DO, atau Surat Jalan..."` to `<FilterBar>`.
5. **Coordination Note:** `FE-CR-06` (Date Label Rename to "Tanggal SPK") and `FE-CR-22` (Done Tab Dropdown Filters) also modify `work-order-filter-bar.tsx`; coordinate merges on `dev`.

</details>

<details>
<summary><b>FE-CR-11</b> — Sidebar Qty Badge</summary>

**Context:** Sidebar Ongoing/Ready labels in `src/components/app-shell/sidebar.tsx` are currently static (`"Ongoing"` and `"Ready To Process"`). `cashier` role does not have access to work-order endpoints and does not see the Work Order menu (`!isCashier`). `apiFetch` in `src/lib/api-client.ts` automatically prepends `/api/v1` and returns `{ ok: true, data } | { ok: false, error }` without raising unhandled errors or toasts.

**Decision:** Qty numbers shown as a pill badge next to each Sidebar menu label (not appended inline into the label text).

**Task:**

1. Create a custom hook `useSummaryCounts` in `src/components/app-shell/sidebar-impl/use-summary-counts.ts` (keeping `sidebar.tsx` concise and under line count limits). Connect to the **BE-CR-07** endpoint via `apiFetch<{ ongoing: number; ready_to_process: number }>("/work-orders/summary-counts")` using local state (manual fetch pattern, **not** useSWR).
2. **Role Guard**: Only trigger the fetch when the user is authenticated and not a cashier (`!isCashier && Boolean(user)`), avoiding unauthorized 403 calls.
3. Render counts as a `CountBadge` pill next to the label in `sidebar.tsx` (e.g. a light-blue pill badge), leaving the label text itself unchanged (`"Ongoing"`, `"Ready To Process"`). Render nothing (fall back to the plain label) while loading or on fetch failure. Do not trigger error toasts on fetch failure so background polling remains silent.
4. Add a periodic refresh mechanism using a polling interval (e.g., 30s) and trigger on navigation (listening to `pathname`). Ensure the timer is properly cleaned up in the `useEffect` return function and guarded against state updates on unmounted components (`isMounted` flag).

</details>

<details>
<summary><b>FE-CR-12</b> — Audit Trail Adjustments</summary>

**Decision:** Add 24h time to the timestamp. **The audit trail has no sort at all** — no client-side sort (remove the existing one) and no server-side sort (BE-CR-14 is cancelled). Every column header is a plain, non-interactive label.

**Task:**

1. In the local `formatTimestamp` (`audit-trail.view.tsx`), switch `toLocaleDateString` → `toLocaleString` (options alone won't render time), adding `hour: "2-digit", minute: "2-digit", hour12: false`.
2. **Remove the existing client-side sort entirely** (do not replace it with anything):
   - In `audit-trail.presenter.tsx`: delete the `handleSort` callback, the `sort: { column: null, direction: "asc" }` state (both the initial state and the reset inside `fetchAuditLogs`), and the now-unused `originalLogs` from state and the `fetchAuditLogs` result mapping. Stop passing `sort` / `onSort` to the view.
   - In `audit-trail.model.ts`: remove `originalLogs`, the `sort` field, and the `onSort`/`sort` props from the view-props type. Drop the now-redundant `Omit<AuditTrailState, "originalLogs">` wrapper on `AuditTrailViewProps` (it becomes a no-op once the field is gone).
   - Leave `fetchAuditLogs(filters, page, limit)` and its `useEffect` deps as-is (no sort threading). `exportAuditLogs(state.filters)` is unaffected — it never received sort.
3. In `audit-trail.view.tsx`, replace **all** `<TableSortHead>` with plain `<TableHead>` (import from `@/components/table`) and remove each `onSort={...}` handler — for **every** column: Record ID/label, User, Field Changed, Old Value, New Value, and Timeline (6 headers today). Remove the `onSort` prop from the view's signature.
4. No `audit-trail-api.ts` changes — do **not** add `sortBy`/`sortOrder` to `GetAuditLogsParams` or `getAuditLogs`. No enum mapping, no BE dependency (BE-CR-14 is cancelled).

</details>

<details>
<summary><b>FE-CR-13</b> — Fieldman ACL Permissions</summary>

**Decision:** Revoke access for 3 fields + dynamic ACL for DO Number. All code claims below were verified accurate against source; the only correction is the deploy ordering (step 5).

**Task:**

1. In `src/features/work-orders/edit/edit-spk-impl/field-permissions.ts`, remove `"order_date"` and `"has_travel_allowance"` from `ONGOING_FIELDMAN_1` Set (ensure `"delivery_order_number"` is retained for the dynamic DO grant in step 3).
2. In `src/features/work-orders/edit/edit-spk-impl/field-permissions.ts`, remove `"order_date"` from `READY_FIELDMAN_2` Set.
3. **DO Number for fieldman_2**: In `src/features/work-orders/edit/edit-spk.presenter.ts`, the `editableFields = useMemo(() => getEditableFields(userRole, status), [userRole, status])` returns the module-singleton Set (`getEditableFields` in `field-permissions.ts` returns the constant Set by reference) — so clone via `new Set(...)` before adding, or you corrupt the singleton for every subsequent render. If `userRole === "fieldman_2" && status === "ready_to_process" && (!workOrder?.delivery_order_number || workOrder.delivery_order_number.trim() === "")`, add `"delivery_order_number"` to the **cloned** Set. Field is snake_case and `string | null` (`work-orders.schema.ts`), so the guard short-circuits safely on null. Add `workOrder?.delivery_order_number` to the `useMemo` dependency array (to recompute when SPK detail finishes loading and satisfy the `react/exhaustive-deps` lint rule). If already filled, leave it locked. Do not modify the static matrix object in `field-permissions.ts` (matching backend BE-CR-09 which grants dynamically per request).
4. In `src/features/work-orders/edit/edit-spk-impl/edit-right-column.tsx`, inside the `<EditableField>` block for `has_travel_allowance`, update `lockedReason` from `"Hanya Super Admin dan Fieldman 1 yang dapat mengedit Uang Jalan Dimuka"` to `"Hanya Super Admin yang dapat mengedit Uang Jalan Dimuka"`. **Merge coordination:** `FE-CR-08` (Read-Only UJ Tambahan) also edits `edit-right-column.tsx` (the `additional_travel_allowance` conditional wrapper); coordinate merges on `dev` to avoid a conflict.
5. **Deployment Dependency — ship ATOMICALLY (same release) with BE-CR-09.** The change is bidirectionally breaking: if **FE ships first**, fieldman_2 submitting DO Number gets a 403 (backend hasn't added the dynamic grant yet); if **BE ships first**, the live FE still lets fieldman_1 edit `order_date`/`has_travel_allowance`, and `computePatch` includes them → 403 on submit. "Deploy AFTER" is therefore NOT safe — only a together/same-release deploy avoids both windows. Coordinate with **BE-CR-08**.

</details>

<details>
<summary><b>FE-CR-14</b> — SPK Section II & III UI</summary>

**Context:** The manual `completion_date` input in Section II is redundant because the system records timestamp transitions automatically (`submitted_at` / `completed_at`). Section III uploads already validate the 4 mandatory files on the backend, but the UI lacks visual mandatory indicators (`*`).

**Decision:** Completion Date removed (Section II). Red asterisk added (Section III).

**Task:**

1. **Section II Form Cleanup:**
   - In `src/features/work-orders/process/process-spk-impl/use-volume-form.ts`: remove `completion_date` from `volumeFormSchema` and `defaultValues`. (Note: `readDraft` remains backwards-compatible with legacy drafts because Zod automatically strips undeclared keys without throwing errors).
   - In `src/features/work-orders/process/process-spk-impl/section-two-volume-form.tsx`: remove the entire `Tanggal Selesai` table row (including input, `ReadOnlyCell`, and `RowActionToggle`), the redundant leading `<SpacerRow />` immediately beneath it, and remove the now-unused `formatDisplayDateIndo` and `Input` imports.
   - In `src/features/work-orders/process/process-spk-impl/use-footer-actions.ts`: remove `completion_date` from the `volume` payload in `editSubmit` and `processSubmit`.
   - In `src/features/work-orders/process/process-spk.presenter.ts`: remove `completion_date` from `volumeForm.form.reset(...)`.
2. **Section II Detail Read-Only View:**
   - In `src/features/work-orders/detail/detail-spk-impl/section-two-volume-readonly.tsx`: remove the `Tanggal Selesai` table row, and remove the now-unused `formatDisplayDateIndo` import.
3. **Section III Mandatory Indicator:**
   - In `src/features/work-orders/process/process-spk-impl/section-three-attachments.tsx`: add `isRequired?: boolean` prop to `CardLabel` rendering `<span className="text-red-500 ml-0.5">*</span>` when true. Pass `isRequired={true}` from `MandatoryCard`.
4. **Development & Release Ordering:**
   - In local development, pair with **BE-CR-16** (backend drops `completion_date` from `processWorkOrderRequestSchema` in `process.schema.ts`, resolving the TypeScript contract for `use-footer-actions.ts`).
   - In UI, coordinate with **FE-CR-17** (which sources Completion Date in the Done tab list table from `completed_at`). All changes ship atomically in the single batch release.
   </details>

<details>
<summary><b>FE-CR-15</b> — Editable Code ID</summary>

**Context:** Customer and Supplier creation/edit modals currently omit the `code` field and rely purely on backend auto-generation. Users need the ability to manually input a Code ID on create and edit to fill sequence gaps left by deleted records. The modals reuse the backend schema as their resolver (`const formSchema = customerCreateSchema` in `customer-modal.tsx`; same for supplier), and `code` flows into the presenter payload (`CustomerCreate`/`SupplierCreate`) and the `*.api.ts` call automatically — no api-layer change needed.

**Decision:** New optional Code ID input in Add & Edit Customer/Supplier modals. **Format IS validated client-side** via the shared `customerCreateSchema`/`supplierCreateSchema` resolver (the `/^CUST\d{4}$/i` regex from **BE-CR-20** fires in `zodResolver` and shows its Bahasa message inline). Only the roller-sequence and active-duplicate checks are backend-only — those are service-level, so display their returned error messages near the `code` input via `setError("code", ...)`.

**Task:**

1. In `src/features/master-data/customers/customers-impl/customer-modal.tsx`:
   - Add `code` to form schema / `defaultValues: { code: "", ... }`.
   - In `useEffect`, prefill `code: customer.code || ""` when `mode === "edit"`, and reset to `""` when `mode === "create"`.
   - Add `<Input label="Kode ID Pelanggan" placeholder="Cth: CUST0001 (opsional)" ... />` to the modal form.
   - In `onFormSubmit`, defensively convert empty string `code` to `undefined` (redundant if BE-CR-20's schema adds the empty-string→`undefined` preprocess, which the resolver already runs — keep it as a guard). If backend returns `DUPLICATE_CUSTOMER_CODE`, or if it returns `VALIDATION_ERROR` **and the message pertains to the code** (e.g., `result.error.message.includes("Kode")` — safe: the only other master-data `VALIDATION_ERROR` is the category-not-found message, which contains "Kategori", not "Kode"), call `setError("code", { type: "server", message: result.error.message })`. (Note: the presenter's `useMasterDataError` always fires a `toast?.error(...)` too, so a code error surfaces both a toast and the inline field error — intentional and consistent with the existing `DUPLICATE_CUSTOMER_NAME` double-surface, no de-dup needed.)
2. In `src/features/master-data/suppliers/suppliers-impl/supplier-modal.tsx`:
   - Apply the same pattern for Supplier (`code: supplier.code || ""`, placeholder `"Cth: SUPP0001 (opsional)"`, error handling for `DUPLICATE_SUPPLIER_CODE` and `VALIDATION_ERROR` (if message includes "Kode") via `setError("code", ...)`).
3. In `src/features/master-data/customers/customers.presenter.ts` and `src/features/master-data/suppliers/suppliers.presenter.ts`:
   - Add `DUPLICATE_CUSTOMER_CODE` ("Kode Pelanggan sudah digunakan") and `DUPLICATE_SUPPLIER_CODE` ("Kode Pemasok sudah digunakan") error mappings in `handleCreate` and `handleUpdate`.
4. **Deploy Order:** Pair with **BE-CR-20** (ships together in the monolithic batch release).

</details>

<details>
<summary><b>FE-CR-16</b> — Bulk Delete Master Data</summary>

**Context:** No selection or floating action bar pattern exists in the application. `src/components/table.tsx` provides low-level primitive table elements; each Master Data feature implements its own dedicated `<EntityTable>` component.

**Decision:** Checkbox + Select All on the active page for all 8 Master Data tables. Absolutely disabled for User Management (`src/features/master-data/users/users.view.tsx`).

**Task:**

1. Create a reusable `FloatingActionBar` component (e.g. in `src/components/floating-action-bar.tsx`) that renders at the bottom of the viewport when items are selected, showing `"{N} item terpilih"` and a `"Hapus"` action button.
2. Update all 8 Master Data table components, each located under `src/features/master-data/<feature>/<feature>-impl/` (e.g. `customers/customers-impl/customer-table.tsx`): `category-table.tsx`, `customer-table.tsx`, `driver-table.tsx`, `location-table.tsx`, `materials-table.tsx`, `supplier-table.tsx`, `travel-allowance-rate-table.tsx`, `vehicle-table.tsx`.
   - Add checkbox column to `<TableHeader>` (with "Select All" checkbox) and `<TableRow>` (with per-row checkbox).
   - Increase `colSpan` by +1 on `<TableLoading>` and `<TableEmpty>`. All 8 already include an Action column, so it is a uniform +1 — concrete targets: categories/drivers/locations 3→4, materials 4→5, customers/suppliers/travel-allowance-rates 5→6, vehicles 9→10. (`travel-allowance-rate-table.tsx` renders flat rows like the rest — no grouping/rowspan to special-case.)
3. Manage selection state in presenters (or create a shared `useTableSelection` hook):
   - Track a **new** `selectedIds: string[]`, distinct from the existing single-item `deleting<Entity>` state used by the current `DeleteConfirmModal` flow.
   - Provide `handleSelectAll` (toggles all rows on the current page) and `handleSelectRow(id)`.
   - Automatically reset `selectedIds` to `[]` whenever `page` changes, search/filter query changes, or after successful bulk delete.
4. Add `bulkDelete(ids: string[])` to all 8 Master Data API files calling the corresponding **BE-CR-15** endpoint.
5. In the 8 Master Data views, render `<FloatingActionBar>` when `selectedIds.length > 0`. Clicking "Hapus" opens `<DeleteConfirmModal>` with dynamic item count copy (e.g. `Hapus {N} Pelanggan`). On confirmation, call the bulk delete API, show a success toast via `ToastContext` (`toast?.success`), reset selection, and refetch by calling the presenter's already-exposed `refetch`/`fetchList` (manual fetch pattern — there is no react-query/SWR to invalidate). **Page guard:** if the batch empties the current page (e.g. deleting every row on the last page), a bare `fetchList` lands on an out-of-range page rendering empty. When `selectedIds.length === current page rows` and `page > 1`, reset `page` (to `1`, or `page - 1`) alongside the selection reset so the refetch shows populated data.
6. Specifically `src/features/master-data/users/users.view.tsx` and `users-table.tsx`: do not add selection checkboxes or bulk delete actions.

</details>

<details>
<summary><b>FE-CR-17</b> — SPK List Table Layout</summary>

**Context:** SPK list tables across Ongoing, Ready, and Done still display "Jenis Order", lack "Sopir", and format timestamps as date-only. The Done tab also incorrectly displays "Nama Material", and still reads legacy `completion_date` instead of `completed_at`. Ready tab lacks Section I completion timestamp (`submitted_at`). **Sequencing:** `item.submitted_at` (Ready tab, step 3) only becomes type-available once **BE-CR-01** is merged, and `item.completed_at` / removal of `item.order_type` / `item.completion_date` come from **BE-CR-12** — keep the BE-CR-01 → (BE-CR-12 + FE-CR-17) order intact or the frontend fails typecheck. Before enabling the Ongoing No. SPK `<TableLink>` for `fieldman_1` (step 2), confirm `fieldman_1` can open `/work-orders/:id/detail` without a 403 (coordinate with **BE-CR-11** / **FE-CR-21**); `cashier` stays plain text.

**Decision:** Realign table headers and data columns to match UAT feedback exactly. Standardize date+time formatting using centralized helper in `src/lib/utils.ts`. Update loading/empty `colSpan` values. Ongoing gains a **Lokasi Tujuan** column (`item.destination_location?.name`); Done gains **Tanggal Selesai Input**. Date semantics per client: **Tanggal Selesai = `submitted_at`** (fieldman-2 klik selesai, ongoing→ready), **Tanggal Selesai Input = `completed_at`** (Section II + lampiran → done).

**Task:**

**Prerequisite (do before step 1):** This card ships in the **same PR as BE-CR-12**, and **BE-CR-01 must already be merged to `dev`**. Confirm `WorkOrderListItem` (`work-orders.schema.ts`) already carries `submitted_at` (BE-CR-01) and `completed_at` + `driver`, and no longer carries `order_type` / `completion_date` (BE-CR-12). Do not wire the Ready-tab `item.submitted_at` cell (step 3) until BE-CR-01 is live, or the FE typecheck fails.

1. In `src/lib/utils.ts`, export a centralized `formatDateTime(isoStr: string | null): string` helper (e.g. `${formatDate(iso, false)} ${formatTime(iso)}`) for consistent timestamp rendering across all SPK tables. **The helper MUST early-return `"-"` when `isoStr` is null/empty** — both `formatDate` and `formatTime` already early-return `""` on null, so a naive concat yields a lone `" "` (blank space) for every nullable cell (`updated_at`, which is SQL-nulled when `updated_at = created_at`; Ready `submitted_at`; Done `completed_at`), regressing the existing `"-"` placeholder. Add comprehensive test cases in `src/lib/__tests__/utils.test.ts`, **including the null → `"-"` case**.
   - **Existing duplicate (verified):** a local `formatDateTime` already exists in `src/features/voucher-redemption/components/history-section.tsx` (module-private, not exported) with a **different** output format — `${formatDisplayDateIndo(iso)} - ${formatTime(iso)}` (Indonesian display date + `" - "` separator) vs. the SPK helper's `${formatDate(iso, false)} ${formatTime(iso)}`. This is a "Duplicating functions" smell the Tech Lead will flag. Decide consciously: **do not blindly repoint `history-section.tsx` at the new util** (its `" - "` / Indo-date rendering would silently change). Either (a) keep the voucher helper local and name the new util distinctly / document why two formats exist, or (b) if the voucher table is acceptable with the SPK format, consolidate onto the util and delete the local copy. Pick one and note it in the PR.
2. In `src/features/work-orders/ongoing/ongoing-list-impl/list-table.tsx` (9 columns total):
   - Headers (9): No. SPK, No. Surat Jalan, Nama Pelanggan, Nopol, Sopir, **Lokasi Tujuan**, Tanggal SPK, Tanggal Diperbarui, Action.
   - Body: render `item.driver?.name || "-"`, **`item.destination_location?.name || "-"` (Lokasi Tujuan, from BE-CR-12)**, format `item.order_date` and `item.updated_at` with `formatDateTime`.
   - Coordinate with **BE-CR-11** and **FE-CR-21**: adopt the **release-wide canonical Ongoing No. SPK expression `{item.work_order_number}`** (per the DECISION note above and FE-CR-18/FE-CR-21 — **never `display_number`**, which is null on Ongoing; do not reintroduce a `display_number` literal that FE-CR-18 will immediately strip out again). Render it inside `<TableLink href={`/work-orders/${item.id}/detail`}>` for `fieldman_1`, `fieldman_2`, and `super_admin` (`cashier` remains plain text to prevent 403 Forbidden navigation). The current code condition is `fieldman_2 || super_admin` and still uses the `{item.display_number || item.work_order_number}` literal — replace both here. Adding `fieldman_1` is only safe once **BE-CR-11** grants `fieldman_1` access to `/work-orders/:id/detail` in this release — **confirm `fieldman_1` gets a non-403 before enabling the link**, otherwise keep `fieldman_1` on plain text. (Note: Ready & Done tables already render `<TableLink>` unconditionally for all roles including `cashier`; cashier-gating there is out of scope for this card.)
   - Remove "Jenis Order" and "Tanggal Dibuat" columns.
   - `<TableLoading>` / `<TableEmpty>` stay at `colSpan={9}` (main has 9; removing Jenis Order + Tanggal Dibuat while adding Sopir + Lokasi Tujuan nets 9 again).
3. In `src/features/work-orders/ready/ready-impl/list-table.tsx` (9 columns total):
   - Headers: No. SPK, No. Surat Jalan, Nama Pelanggan, Nopol, Sopir, Tanggal SPK, Tanggal Selesai, Tanggal Diperbarui, Action.
   - Body: render `item.driver?.name || "-"`, Tanggal Selesai from `item.submitted_at` (**BE-CR-01**), format timestamps with `formatDateTime`.
   - Remove "Jenis Order" and "Tanggal Dibuat" columns.
   - Keep `<TableLoading>` and `<TableEmpty>` `colSpan={9}`.
4. In `src/features/work-orders/done/done-list-impl/list-table.tsx` (10 columns total):
   - Headers (10): No. SPK, No. Surat Jalan, Nama Pelanggan, Nopol, Sopir, Tanggal SPK, Tanggal Selesai, **Tanggal Selesai Input**, Tanggal Diperbarui, Action.
   - Body: render `item.driver?.name || "-"`, **Tanggal Selesai from `item.submitted_at`** (fieldman-2 klik selesai; NOT `completed_at`), **Tanggal Selesai Input from `item.completed_at`** (Section II → done; replaces the legacy `item.completion_date` read), format timestamps with `formatDateTime`.
   - Remove "Jenis Order", "Nama Material", and "Tanggal Dibuat" columns. **Note (verified):** the "Nama Material" removal is layout-only — **BE-CR-12** does **not** drop `material` from `workOrderListItemSchema` (it removes only `order_type` and `completion_date`), so deleting the `item.material?.name` cell has no backend dependency and needs no schema change. Do not wait on or add a BE card for it. By contrast, the `item.order_type` and `item.completion_date` reads removed here **are** coupled to BE-CR-12's schema removal (see step 5 GUARD).
   - Update `<TableLoading>` and `<TableEmpty>` props from `colSpan={11}` to `colSpan={10}`.
5. **GUARD:** You MUST ship this card in the **same PR** as **BE-CR-12**. BE-CR-12 removes `order_type` from the shared `workOrderListItemSchema`, so the frontend must stop reading `item.order_type` at the same time to prevent a TypeScript build failure.

</details>

<details>
<summary><b>FE-CR-18</b> — Table Sorting (Global)</summary>

**Context:** Master Data tables and SPK tables currently render static `<TableHead>` headers without sorting state or sort icons. `TableSortHead` already exists in `src/components/table.tsx`.

**Decision:** Wrap `TableSortHead` ONLY on client-whitelisted columns. **Master Data (6 entities):** Pelanggan (Kode ID, Nama, Inisial), Pemasok (Kode ID, Nama, Inisial), Barang/Jasa (Kode ID, Nama), Lokasi (Kode Lokasi, Lokasi Asal Tujuan), Kendaraan (Nopol, Volume), Sopir (Kode ID, Nama). The **Kategori** column stays plain on Pelanggan/Pemasok/Barang-Jasa. **Uang Jalan (travel-allowance) and Users get NO sort headers at all.** **SPK:** Ongoing → No. SPK + Tgl SPK; Ready → + Tgl Selesai; Done → No. SPK + Tgl SPK + Tgl Selesai + Tgl Selesai Input. Every other column (Nama Pelanggan, No. SJ, Nopol, Sopir, Lokasi Tujuan, Tgl Diperbarui) stays a plain, non-interactive `<TableHead>`.

**Task:**

1. Use the existing sort header component `TableSortHead` from `src/components/table.tsx`.
2. **Master Data Presenters & API Clients (6 sortable entities):**
   - In the 6 sortable Master Data presenters (`customers`, `suppliers`, `materials`, `locations`, `vehicles`, `drivers`), add local state `sortColumn: string | null` and `sortDirection: "asc" | "desc" | undefined`. **Do NOT add sort to `categories`, `travel-allowance-rates`, or `users`.**
   - Implement `handleSort(column)` using a 3-way toggle (`asc` → `desc` → `null`/`undefined` reset to default) and reset `page` to `1` on sort change.
   - Update those 6 Master Data API client files (`*.api.ts`) to accept `sortBy` and `sortOrder` query parameters.
3. **Master Data Table Components (Coordinate with FE-CR-16):**
   - In the 6 sortable Master Data table components under `src/features/master-data/<entity>/<entity>-impl/`, replace `<TableHead>` with `<TableSortHead isActive={sortColumn === "..."} sortOrder={sortDirection} onSort={() => onSort("...")}>` **only for the whitelisted columns** (see Decision). Keep the **Kategori** column (Pelanggan/Pemasok/Barang-Jasa) and any non-whitelisted column (vehicle dimensions, supplier) as plain `<TableHead>`.
   - `users-table.tsx` **and the `travel-allowance-rates` table** remain entirely plain `<TableHead>` (no sort).
4. **SPK Presenters, API Clients, & Tables (Coordinate with FE-CR-17):**
   - **Precondition (load-bearing, not cosmetic):** implement on a branch where **FE-CR-17** is already merged. On `main` the three `list-table.tsx` files still render `Jenis Order`, `Tanggal Order`, `Tanggal Dibuat` and have **no Sopir/Driver column** — the `Sopir` column, the removal of `Jenis Order`, and the `Tanggal SPK` label are all introduced by FE-CR-17 (paired with BE-CR-12's driver column). Wrapping headers the card names below before FE-CR-17 lands references non-existent columns. Adopt the frozen No. SPK expression `{item.work_order_number}` (condition `fieldman_1 || fieldman_2 || super_admin`, cashier plain text) — do not reintroduce a `display_number` literal.
   - In `ongoing-list.presenter.ts`, `ready-list.presenter.ts`, and `done-list.presenter.ts`: add `sortColumn` and `sortDirection` state, 3-way `handleSort`, and reset `page` to `1` on sort change.
   - In `ongoing-list.api.ts`, `ready-list.api.ts`, and `done-list.api.ts`: pass **`sort` and `order`** in `URLSearchParams` (the SPK list API uses `sort`/`order` per BE-CR-13 — **NOT** `sortBy`/`sortOrder`).
   - In `ongoing-list-impl/list-table.tsx`: wrap **only No. SPK and Tanggal SPK** with `TableSortHead`. Keep No. SJ, Nama Pelanggan, Nopol, Sopir, Lokasi Tujuan, Tanggal Diperbarui as plain `<TableHead>`.
   - In `ready-impl/list-table.tsx`: wrap **only No. SPK, Tanggal SPK, and Tanggal Selesai** (`submitted_at`). Keep the rest plain.
   - In `done-list-impl/list-table.tsx`: wrap **only No. SPK, Tanggal SPK, Tanggal Selesai (`submitted_at`), and Tanggal Selesai Input (`completed_at`)** with `TableSortHead`. Keep No. Surat Jalan, Nama Pelanggan, Nopol, Sopir, Tanggal Diperbarui as plain `<TableHead>`. **(No. SJ is NOT sortable on Done; Done-sort = No. SPK + date columns only.)**
5. **Merge collision:** all three `list-table.tsx` files are also edited by BE-CR-11, FE-CR-17, and FE-CR-21 (see coordination notes for those cards). Sequence FE-CR-18 after FE-CR-17 and settle the shared No. SPK cell before merging to `dev`.
6. Sort state is not persisted — resets to default on page refresh (local `useState` only).
7. **Contract note:** the SPK API clients forward `sort`/`order`, honored once **BE-CR-13** lands the enum whitelist + per-status enforcement. Shipped before BE-CR-13 the params are silently ignored (sort no-ops, no crash); the batch release lands them together.

</details>

<details>
<summary><b>FE-CR-19</b> — Reprint Action Buttons</summary>

**Context:** In the Ongoing tab, Cashier currently has unintended access to Reprint and Edit buttons via the fallback branch. In the Ready to Process tab, Fieldman 1 and Super Admin lack voucher reprint actions. In the Done tab, Super Admin lacks Reprint SPK. Fieldman 2 access is already correct across all tabs.

**Decision:** Fieldman 1 and Super Admin can reprint SPK, Voucher UJ, and Additional UJ in Ongoing and Ready tabs. In the Done tab, only Super Admin can reprint SPK (voucher reprint is hidden). Fieldman 2 and Cashier have no reprint access. For redeemed vouchers, clicking reprint opens the archive document directly without calling the mutating reprint API.

**Task:**

1. In `src/features/work-orders/ongoing/ongoing-list-impl/action-menu.tsx`:
   - Separate the `userRole === "cashier"` branch: return `null` (Cashier has no actions in Ongoing).
   - Remove `!isPrimaryVoucherRedeemed` and `!isAdditionalVoucherRedeemed` visibility checks so "Reprint Voucher UJ" and "Print Voucher UJ Tambahan" remain visible when vouchers exist.
   - Update `handleReprintPrimary` and `handleReprintAdditional` (read status/id from the list item fields `item.primary_voucher_status` / `item.primary_voucher_id` and `item.additional_voucher_status` / `item.additional_voucher_id`, not a bare `status`/`id`):
     - If `item.primary_voucher_status === "redeemed"`, bypass the `POST /reprint` API and immediately open `window.open('/print/vouchers/' + item.primary_voucher_id, '_blank')` (or `/print/additional-vouchers/' + item.additional_voucher_id`). This hits the read-only print HTML endpoint (`GET /documents/vouchers/:id`), which BE-CR-19 augments with the archive marker — no DB mutation.
     - If `item.primary_voucher_status === "active"`, call the respective `reprint...` API method to increment reprint count and open the returned `print_url`.
     - No `invalidated` branch is needed: the Ongoing/Ready list subquery (`work-order-list.queries.ts`) filters `ne(vouchers.status, "invalidated")` and surfaces only the latest voucher, so `*_voucher_status` is always `active` or `redeemed`. The two-way branch is exhaustive.
2. In `src/features/work-orders/ready/ready-impl/action-menu.tsx` and `src/features/work-orders/ready/ready-list.api.ts`:
   - Add `reprintPrimaryVoucher` and `reprintAdditionalVoucher` methods to `readyListApi` (or import from ongoing list API).
   - For `fieldman_1` and `super_admin`: render `TableActionMenu` containing `Detail SPK`, `Reprint SPK` (`/print/work-orders/${item.id}`), `Reprint Voucher UJ` (when primary voucher exists), and `Print Voucher UJ Tambahan` (when additional voucher exists). Apply the same active vs redeemed handler logic.
   - For `fieldman_2`: retain `Proses SPK` link only.
   - For `cashier`: return `null`.
   - Note: Coordinate with `FE-CR-21` Part A which adds `Edit SPK` for Super Admin in the Ready tab.
3. In `src/features/work-orders/done/done-list-impl/action-menu.tsx`:
   - For `userRole === "super_admin"`: add `Reprint SPK` (`<DropdownLink href={'/print/work-orders/' + item.id} target="_blank">Reprint SPK</DropdownLink>`). Do not include voucher reprint buttons.
   - For `fieldman_1`: retain `Detail SPK` link only.
   - For `fieldman_2` and `cashier`: return `null`.

</details>

<details>
<summary><b>FE-CR-20</b> — Manual Voucher Redemption</summary>

**Context:** The Fieldman/Super Admin redemption history modal in `redemption-history-modal.tsx` currently displays `VCH-{truncateUuid(row.voucherId)}` which exposes the first 8 characters of the voucher UUID (the sensitive Voucher Code used to redeem funds) — a security leak. The safe display number (`voucher_number`) is already resolved and returned in `WorkOrderDetail.voucher_redemptions[i].voucher_number` by `detail.service.ts`, but `buildRedemptionRows` omitted it. The Cashier history page in `history-section.tsx` is already correct and uses `row.voucherNumber`.

**Decision:** "Nomor Voucher" (`VCH-<SPK number>`, safe) is displayed consistently across all tables and modals. "Kode Voucher" (sensitive 8-character credential) is never displayed in lists or modals, and is cleared from input state after submission. Cashier scanner area gets a manual input fallback.

**Task:**

1. In `src/features/work-orders/detail/detail-spk-impl/redemption-history-modal.tsx`:
   - Add `voucherNumber: string` to `RedemptionRow` type.
   - In `buildRedemptionRows(wo)`, map `voucherNumber: vr.voucher_number`.
   - In the table body row render, replace `VCH-{truncateUuid(row.voucherId)}` with `row.voucherNumber`.
   - Remove the unused `truncateUuid` import from `src/lib/utils`.
2. In `src/features/voucher-redemption/components/scanner-section.tsx`, add a manual "Kode Voucher" input field (8-character hex `[0-9a-f]`, auto-uppercase, alphanumeric filter) and a "Cari" / "Redeem" button alongside the camera viewport as a fallback when the camera is unavailable or the QR is damaged.
3. In `src/features/voucher-redemption/voucher-redemption.presenter.ts` and `voucher-redemption.api.ts`:
   - **Transport contract (matches BE-CR-17):** the 8-char code is sent on the existing `?t=` param — reuse `scanVoucher(code)` for lookup and `redeemVoucher(scannedVoucher.id, code)` for redeem. No new param or API function is added; the code rides the same `t` the QR token uses. The lookup returns the **full** `voucher_id`, which becomes the redeem path segment.
   - Implement `handleManualLookup` to search voucher details by 8-character code via `scanVoucher` and populate `scannedVoucher`. Replicate `handleScan`'s busy-guards (`if (isScanning || isRedeeming || scannedVoucher) return`).
   - Store the entered code where `handleRedeem` reads it (it currently gates on `scannedVoucher && qrToken` and passes `qrToken` as `?t=`) — for manual input the code plays the role of `qrToken`, so set that state on successful lookup. Update `handleRedeem` to pass the manual code to `voucherRedemptionApi.redeemVoucher`.
   - Clear the input field and sensitive code state immediately upon redemption **and on cancel** (both paths must wipe the code, not just the redeem path).
4. Ensure consistent UI labeling:
   - Display label across history tables and modals: `"Nomor Voucher"` (e.g. `VCH-260110-0017`).
   - Manual input field label: `"Kode Voucher"` (e.g. `c7a1f9e2`).
   </details>

<details>
<summary><b>FE-CR-21</b> — Action Menu & Link</summary>

**Context:** In `src/features/work-orders/ready/ready-impl/action-menu.tsx`, the fallback Action menu is shared between Super Admin and Cashier — adding "Edit SPK" unconditionally would leak edit navigation to Cashier. In `src/features/work-orders/ongoing/ongoing-list-impl/list-table.tsx`, the No. SPK column only renders `<TableLink>` for Fieldman 2 and Super Admin, preventing Fieldman 1 from clicking through to check voucher redemption status.

**Decision:** Edit SPK in the Ready tab is restricted to Super Admin only. The No. SPK link in the Ongoing tab is opened for Fieldman 1 (while Cashier remains excluded to prevent 403 Forbidden navigation).

**Task:**

1. In `src/features/work-orders/ready/ready-impl/action-menu.tsx`:
   - Import `Edit2` from `lucide-react`.
   - Render `<DropdownLink href={`/work-orders/${item.id}/edit`} onClickAction={() => actionMenuRef.current?.closeMenu()} icon={<Edit2 size={14} />}>Edit SPK</DropdownLink>` conditionally only when `userRole === "super_admin"`.
   - Ensure `userRole === "cashier"` does not receive the Edit SPK option (coordinate with `FE-CR-19` which returns `null` for cashier).
2. In `src/features/work-orders/ongoing/ongoing-list-impl/list-table.tsx`:
   - Update the No. SPK cell condition to render `<TableLink href={`/work-orders/${item.id}/detail`}>{item.work_order_number}</TableLink>` when `userRole === "fieldman_1" || userRole === "fieldman_2" || userRole === "super_admin"` (aligning with `BE-CR-11`).
   - Render plain text `{item.work_order_number}` for `userRole === "cashier"` (or unauthenticated roles).
   - **403 prerequisite — VERIFIED, no action needed:** `GET /api/v1/work-orders/:id/route.ts` is `withRbac(["fieldman_1", "fieldman_2", "super_admin"], detailHandler)`, so Fieldman 1 is authorized on the detail route and Cashier is not. Fieldman 1 already reaches `/work-orders/:id/detail` via the Ready-tab "Detail SPK" link (`ready-impl/action-menu.tsx`). Enabling the Ongoing link for Fieldman 1 is safe; Cashier must stay plain text.
3. **Coordination Note:** `FE-CR-19` modifies `ready-impl/action-menu.tsx`; `BE-CR-11`, `FE-CR-17`, and `FE-CR-18` modify `ongoing-list-impl/list-table.tsx`. Coordinate merges on `dev`.

</details>

<details>
<summary><b>FE-CR-22</b> — Done Tab Dropdown Filters</summary>

**Context:** Tokenized text search (`q`) in the Done tab is restricted to direct `work_orders` table columns for performance. Users need the ability to filter Done SPK records by Customer. The client narrowed the Done relation dropdown to **Customer only** — Vehicle Plate Number and Driver were removed.

**Decision:** Provide a **Customer** autocomplete filter ("Filter By: Pelanggan") next to the Done search input, sending `customer_id` to the API. Vehicle/Driver options are removed.

**Task:**

1. In `src/features/work-orders/components/work-order-filter-bar.tsx` **(Customer-only)**:
   - Add optional props: `showCustomerFilter?: boolean`, `selectedCustomerId?: string | null`, `onSelectedCustomerChange?: (id: string | null) => void`. The earlier `filterRelationType` / vehicle / driver machinery is **dropped** (client kept only Pelanggan).
   - When `showCustomerFilter` is true (Done tab), render a "Filter By: Pelanggan" label + a single `<AutocompleteField resource="customers" displayKey="name" placeholder="Pilih Pelanggan..." />`. (No type `<select>` is needed with a single relation.)
   - Pass `key="customer"` and `value={selectedCustomerId}` (type `string | null`) to `<AutocompleteField>`. Do NOT force `value={selectedCustomerId ?? ""}` (passing `""` triggers an internal `useEffect` in `AutocompleteField` that erases active typing when clearing the selection).
   - Clearing the selection calls `onSelectedCustomerChange(null)`.
2. In `src/features/work-orders/done/done-list.api.ts`:
   - Update `doneListApi.getDone` to accept an optional `customerId?: string` and append `customer_id` to the URL query when present. **Do NOT add `vehicle_id`/`driver_id`**.
3. In `src/features/work-orders/done/done-list.presenter.ts`:
   - Add state for `selectedCustomerId` (`string | null`).
   - When the customer selection changes, reset `page` to 1 and trigger `fetchList` passing `customer_id`.
   - Combine seamlessly with existing `debouncedQuery` (`q`), `dateFrom`, `dateTo`. The multi-date (Tgl Selesai / Tgl Selesai Input) filtering + date-type tickbox is added by **FE-CR-25**; this card keeps the existing single `dateFrom`/`dateTo` range (= Tgl SPK).
4. In `src/features/work-orders/done/done-list.view.tsx`:
   - Pass `showCustomerFilter={true}`, `selectedCustomerId`, and `onSelectedCustomerChange` from the presenter to `<FilterBar>`.
5. **Coordination Note:** `FE-CR-02` (First-Keystroke / "use client" fix), `FE-CR-06` (Date Label Rename), and `FE-CR-10` (Search Placeholder Fixes) also modify `work-order-filter-bar.tsx`; coordinate merges on `dev`. **Soft dependency on BE-CR-04:** `customer_id` already exists in `list.schema.ts` + `FindWorkOrdersParams` and works end-to-end today, so this card is not blocked by BE-CR-04. **Impl note:** `doneListApi.getDone` takes **positional** args `(page, limit, query, dateFrom, dateTo)` — append `customerId` **after** `dateTo`, do not insert it mid-list. **AutocompleteField hazard confirmed:** it has a `useEffect(..., [value])` that clears active typing when `value === ""` — pass `value={selectedCustomerId}` (type `string | null`), never `?? ""`.

</details>

<details>
<summary><b>FE-CR-23</b> — Auto-Download Print SPK</summary>

**Context:** Currently, submitting the Create SPK form only displays a success toast and leaves the user on the form to click "Cetak" manually. Auto-downloading PDFs immediately after submission improves driver dispatch speed. `create-work-order.presenter.ts` is currently at ~263 lines, so adding download routines directly inline risks breaching the 300-line maximum file length rule.

**Decision:** After successful SPK submission (`result.ok`), automatically download the SPK PDF and Voucher PDF (if travel allowance is present via `result.data.primary_voucher_id`), then redirect to the Ongoing list (`/work-orders/ongoing`). Manual print buttons and `/print/*` routes remain intact. Extract download helpers into `create-work-order.api.ts` to strictly observe the 250/300-line limit.

**Task:**

1. In `src/features/work-orders/create/create-work-order.api.ts`, add API client methods using `apiFetchBlob` and helper utilities:
   - `getWorkOrderPdf(id: string): Promise<ApiResult<Blob>>` calling `GET /documents/work-orders/${id}/pdf`.
   - `getVoucherPdf(voucherId: string): Promise<ApiResult<Blob>>` calling `GET /documents/vouchers/${voucherId}/pdf`.
   - Helper function `downloadCreatedWorkOrderFiles(workOrderId: string, workOrderNumber: string, dateStr: string, primaryVoucherId: string | null)` to encapsulate fetching and triggering blobs via `downloadBlob` (from `@/lib/excel-helpers`), keeping the presenter concise. Ensure a small microtask tick between blob downloads to prevent browser popup blockers from dropping the second download.
2. In `src/features/work-orders/create/create-work-order.presenter.ts` inside `handleSend`:
   - When `createWorkOrderApi.create(values)` returns `result.ok`:
     - Immediately call `clearDraft(draftKey)` and `clearDraft(labelsDraftKey)` to prevent duplicate submissions if subsequent downloads encounter network hiccups.
     - Delegate to the download helper: trigger SPK PDF download (`SPK-<work_order_number>-<Date>.pdf`) and, if `result.data.primary_voucher_id` is present, voucher PDF download (`Voucher-<work_order_number>-<Date>.pdf`).
     - Await download resolutions (or isolate with `Promise.allSettled`), display success toast (`"SPK berhasil dikirim"`), and then navigate to `/work-orders/ongoing` via `router.push`.
     - If a PDF fetch fails, display a warning toast (`"SPK berhasil dibuat, namun gagal mengunduh PDF. Anda dapat mencetak dari daftar Ongoing."`) without crashing or blocking navigation.
   - Ensure `create-work-order.presenter.ts` remains well below the 300-line ceiling (split proactively at 250 lines).
3. Filename format: strictly use `result.data.work_order_number` (e.g. `SPK-260110-0017-2026-01-10.pdf`), never use `display_number` (which is null in Ongoing status). **Verified present:** `work_order_number` and `primary_voucher_id` both exist on the create response (`create.schema.ts`, `create.handler.ts`); the presenter already reads `result.data.primary_voucher_id` (with `|| null`). The voucher-download branch is unblocked specifically by **BE-CR-21 step 6** (the `primaryVoucherId` service fix) — until that lands, `primary_voucher_id` stays null and the voucher PDF is silently skipped (not an error). The two PDF endpoints also come from BE-CR-21; a fetch failure must fall through to the warning toast without blocking navigation.
4. **Don't modify** the existing "Print" button and `window.open` logic in `handlePrint` or `/print/work-orders/[id]`.

</details>

<details>
<summary><b>FE-CR-24</b> — Column-Search Tickbox UI</summary>

**Context:** No column-selection ("tickbox") UI exists anywhere today (verified). The client wants it on Master Data **Barang/Jasa, Kendaraan, Uang Jalan** and on **WO Ongoing + Ready**. Pelanggan/Pemasok (all columns), Lokasi (asal-tujuan), and Sopir (nama) get plain single-scope search with NO tickbox.

**Decision:** A multi-select checkbox group ("Cari di kolom:") next to the search box, defaulting to all columns checked, sending the checked keys as `searchColumns` to the API (BE-CR-23).

**Task:**

1. Build a reusable `SearchColumnsPicker` (checkbox group) — accepts the column option list + selected keys + onChange. Keep it under the file-size limits; place in a shared components folder.
2. **Master Data** (`materials`, `vehicles`, `travel-allowance-rates` features): add `searchColumns` state to each presenter (default = all keys), render the picker in the view near `master-data-filter-bar`, and forward `searchColumns` through the `*.api.ts` calls. Column labels come from the table headers.
3. **WO Ongoing/Ready** (`ongoing-list`, `ready-list` presenters/views/apis): add the picker with the labels No. SPK, No. SJ, Nama Pelanggan, Nopol, Sopir, Lokasi Tujuan; forward `searchColumns`. **Contract — send BE-CR-23's exact enum keys, not the Indonesian labels:** `work_order_number`, `delivery_note_number`, `customer_name`, `plate_number`, `driver_name`, `destination_location` (the labels are display-only; wrong strings are rejected by the Zod `z.enum`). Master-data keys likewise must match BE-CR-23's whitelist exactly (materials `["code","name","category"]`, vehicles `["plate_number","category","supplier","volume"]`, travel-allowance `["origin_location","destination_location","category"]`). Combine with the existing `q` debounce. **Transitive gate:** the WO Ongoing/Ready picker is blocked until BE-CR-23 → BE-CR-12 land (the driver + destination-location JOINs the WO relation-column search relies on do not exist yet); the master-data pickers only need BE-CR-23.
4. Do NOT add the picker to Pelanggan/Pemasok/Lokasi/Sopir master data, to the Done tab, or to Users.
5. Reset `page`→1 when the column selection changes.

**Depends on:** BE-CR-23.

</details>

<details>
<summary><b>FE-CR-25</b> — WO Multi-Date Filter UI (Tickbox)</summary>

**Context:** `work-order-filter-bar.tsx` currently has one date range (`dateFrom`/`dateTo`) labelled "Tanggal Order" (verified). The client wants: Ready → add a Tanggal Selesai filter; Done → add Tanggal Selesai + Tanggal Selesai Input; each with a tickbox to choose which date column(s) to filter (combine or standalone). Ongoing is unchanged (Tanggal SPK only). The client said "belum ada gambaran penempatan" — layout to be confirmed with PM/design.

**Decision:** Extend the filter bar with a per-tab set of date-range inputs, each gated by a checkbox: Ongoing = {Tgl SPK}; Ready = {Tgl SPK, Tgl Selesai}; Done = {Tgl SPK, Tgl Selesai, Tgl Selesai Input}. Send only the checked ranges.

**Task:**

1. In `work-order-filter-bar.tsx`, add optional props for the extra ranges (`submittedFrom/To`, `completedFrom/To`) plus per-date "active" toggles, keeping the existing `dateFrom/To` (= Tgl SPK / `order_date`). Only render the ranges the caller enables.
2. In `ready-list.presenter.ts`: add `submittedFrom/To` state + toggle; forward to `getReady` → `submitted_from`/`submitted_to` (BE-CR-24).
3. In `done-list.presenter.ts` + `done-list.api.ts`: add `submittedFrom/To` and `completedFrom/To` state + toggles; forward `submitted_from/to` and `completed_from/to`. Combine with `q`, `customer_id` (FE-CR-22), and the `order_date` range. **Land after FE-CR-22** — `done-list.api.ts` has no `customer_id` wiring yet, so the "combine with `customer_id`" step depends on that card being merged first.
4. Ongoing untouched.
5. **Open question for PM/design:** exact placement/layout of the multi-date tickbox (combined control vs separate rows). Implement a straightforward stacked layout; revisit on design.

**Depends on:** BE-CR-24. Coordinate merges on `work-order-filter-bar.tsx` with FE-CR-06 / FE-CR-10 / FE-CR-22.

</details>

<details>
<summary><b>FE-CR-26</b> — Cashier Redemption Date-Type Filter UI</summary>

**Context:** `src/features/voucher-redemption/components/history-section.tsx` already has a search box ("Cari no. voucher atau penerima...") and a `Dari`/`Sampai` date range bound to `dateFrom`/`dateTo` (verified). The client wants the date range to optionally target Tanggal Cetak instead of Tanggal Pencairan.

**Decision:** Add a small dropdown next to the date range: "Tanggal Pencairan" (default, `redeemed_at`) vs "Tanggal Cetak" (`issued_at`), sending `date_field` to the API (BE-CR-25). The client noted "dropdown atau filter date terpisah belum tau gambarannya" — a single dropdown + shared range is the simplest; confirm with PM.

**Task:**

1. Add `dateField` state (`"redeemed_at" | "issued_at"`, default `"redeemed_at"`) to the redemption-history presenter (`components/voucher-history.presenter.ts`), threading it into the existing `fetchHistory(...)` params object.
2. Render the dropdown in `history-section.tsx` next to `Dari`/`Sampai`.
3. In the redemption-history API call, send `date_field` (BE-CR-25): add `date_field?: "issued_at" | "redeemed_at"` to the params type in `voucher-redemption.api.ts` and `query.set("date_field", date_field)` when present (the api sets each query key by hand). Reset `page`→1 on change.
4. Search box + tokenization are already handled (BE-CR-04); no change to the search input here.

**Depends on:** BE-CR-25 (the full handler→service→query plumbing, not just the schema — otherwise this dropdown POSTs `date_field` that the backend silently ignores).

</details>

<details>
<summary><b>FE-CR-27</b> — Remove List-Page Header Descriptions</summary>

**Context:** The list pages render a gray subtitle paragraph under the page title. The strings are generic filler ("Halaman ini memungkinkan Anda untuk memantau perubahan data pelanggan secara menyeluruh.") and the three SPK list views share an identical placeholder-sounding line ("Deskripsi mendalam tentang sistem manajemen work order..."). Two render paths exist:

- **Master Data** — the shared wrapper `src/features/master-data/components/master-data-page.tsx` takes a **required** `description: string` prop (line ~12) and prints it in a gray `<p>` (line ~73). All 9 master-data list views pass it.
- **Work Orders (SPK)** — the shared `src/components/page-content.tsx` renders an **optional** `description?: ReactNode` in a gray `<p>` (lines ~23–26). The SPK list views pass it directly.

`PageHeader` itself (`src/components/page-header.tsx`) has no description prop and is not involved.

**Decision:** Remove the descriptive subtitle **from the list pages only** — the 9 Master Data list tables and the 3 SPK list tables (Ongoing/Ready/Done). Everything else (SPK form pages, modals, dialogs) is out of scope. Keep the render components; just strip the page-level copy.

**Expectation:** No subtitle paragraph appears under the title on any Master Data or SPK list page. SPK form-page subtitles, modal subtitles, and confirmation-dialog copy are left untouched.

**Task:**

1. **Master Data wrapper (9 list tables):** In `src/features/master-data/components/master-data-page.tsx`, remove the `description` prop from the component's props type and delete the `<p>` that renders it. Then remove the `description={...}` prop from all 9 views:
   - `customers.view.tsx` (~L44), `suppliers.view.tsx` (~L44), `materials.view.tsx` (~L44), `vehicles.view.tsx` (~L44), `drivers.view.tsx` (~L43), `locations.view.tsx` (~L43), `categories.view.tsx` (~L43), `travel-allowance-rates.view.tsx` (~L43), `users.view.tsx` (~L37).
2. **SPK list tables (3):** Leave `PageContent`'s optional `description?` prop **intact** (don't change the component), and remove the `description={...}` string passed at:
   - `work-orders/ongoing/ongoing-list.view.tsx` (~L37), `work-orders/ready/ready-list.view.tsx` (~L40), `work-orders/done/done-list.view.tsx` (~L36).
3. **Out of scope — ignore entirely:** SPK form pages (`create-work-order.view.tsx`, `edit-spk.view.tsx`, `add-allowance.view.tsx`), the `subtitle=` prop on `*-modal.tsx` form modals, `description=` on `delete-confirm-modal` usages, and the `PageContent description` inside `work-orders/detail/detail-spk-impl/redemption-history-modal.tsx`.
4. No Backend changes. Verify no now-unused imports/vars remain (dead-code prohibition) and that `type-check`/`lint` pass after dropping the required `description` prop from the master-data wrapper.

</details>

<details>
<summary><b>FE-CR-28</b> — Session-Revoked Notice on Login</summary>

**Context:** FE-CR-01's silent refresh redirects to `/login?returnTo=...` on any refresh failure with no explanation — a genuinely expired session and a session kicked by a newer login (BE-CR-05, surfaced as `SESSION_REVOKED` by BE-CR-26) look identical to the user: they just land back on the login form.

**Decision:** When the refresh failure carries the `SESSION_REVOKED` code, append a `reason=session_revoked` query param to the login redirect (alongside the existing `returnTo`) and show a distinct message on the login page instead of the silent default.

**Expectation:** A user kicked by a login on another device sees a message on `/login` explaining why (e.g. "Akun Anda login di perangkat lain"). A user whose session merely expired naturally sees no such message — same behavior as today.

**Task:**

1. In `src/lib/api-client-refresh.ts`, have `callRefreshEndpoint`/`executeRefresh` surface the failure's error code (not just `null`) so `executeRequest` (`src/lib/api-client.ts`) knows whether the refresh failed with `SESSION_REVOKED` specifically. Note `callRefreshEndpoint` currently returns on `!response.ok` **without reading the body** — parse the error envelope (`{ error: { code } }`) on the 401 inside the existing try/catch, and fail-safe to a generic failure (no reason) on malformed/non-JSON bodies so the redirect still happens. Match the code string `"SESSION_REVOKED"` byte-for-byte with BE-CR-26.
2. Update `redirectToLogin()` to accept an optional reason and append `&reason=session_revoked` to the constructed URL only for that code; leave the URL unchanged for every other failure (`REFRESH_EXPIRED`, `UNAUTHORIZED`, network errors).
3. In `login.presenter.ts` (or `login.view.tsx`), read the `reason` param on mount **via `window.location.search` + `URLSearchParams`** (the existing convention in `resolvePostLoginDestination`, `use-auth.tsx`) — **do NOT use `useSearchParams()`**: the login page has no `<Suspense>` boundary, so `useSearchParams()` would break `bun run build`. When it equals `session_revoked`, show a toast/banner distinct from the normal login flow, fired independently of the existing already-authenticated redirect effect and only once. Do not persist or reuse this param beyond the initial mount.
4. Add cases to `src/lib/__tests__/api-client.test.ts` asserting the redirect URL contains `reason=session_revoked` when the mocked refresh response carries that code, and omits it for a plain `REFRESH_EXPIRED` mock.

**Depends on:** BE-CR-26 (the distinguishable error code this card consumes).

</details>

---

## Database (DB) Tasks

| Card ID      | PM Card Title                              | Task Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Owner | Difficulty | Est  |
| :----------- | :----------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---- | :--------- | :--- |
| **DB-CR-01** | **pg_trgm GIN Indexes**                    | Create a Drizzle migration: `CREATE EXTENSION IF NOT EXISTS pg_trgm`. Create GIN indexes (`gin_trgm_ops`) on `work_orders.work_order_number`, `display_number`, `delivery_note_number`, `delivery_order_number`, `customers.name`, `locations.name`, `expression index on REPLACE(vehicles.plate_number, ' ', '')`, `drivers.name`. Follow the `add-drizzle-migration` skill. PG pinned `postgres:16-alpine` everywhere → `pg_trgm` trusted, owner-installable (prereq satisfied). Plate index expression must byte-match BE-CR-04's predicate (verify `index scan` via `EXPLAIN`). Build out-of-band / CONCURRENTLY on prod to avoid write outage — run `CREATE EXTENSION IF NOT EXISTS pg_trgm` **manually before** the out-of-band build (`gin_trgm_ops` doesn't exist until then), and **the out-of-band index MUST use the exact index name Drizzle generates**, or the migrate step's `CREATE INDEX IF NOT EXISTS` still fires an in-transaction write-locking build. Land **first** (DB-CR-01→03; **DB-CR-02 cancelled**); extension + `IF NOT EXISTS` are hand-edits, re-apply on any regenerate, note deviation in PR. **Deploy with:** BE-CR-04. | BE1   | 🟢 Minor   | 0.3d |
| **DB-CR-02** | **Clean Up Data "Satuan"** — ~~CANCELLED~~ | **Cancelled:** the `"unit"`/`"Satuan"` category type is **kept**, so its `categories` rows are valid data, not stale — nothing to delete. No migration, no pre-flight query. Frees a migration slot (DB-CR-01 is 0012, DB-CR-03 moves up to 0013 after it). See BE-CR-02.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | BE1   | ⚪ N/A     | 0d   |
| **DB-CR-03** | **Drop Completion Date Column**            | Create a Drizzle migration to drop the `completion_date` column from `work_order_volumes` (`ALTER TABLE "work_order_volumes" DROP COLUMN "completion_date"`). Clean metadata drop with no index or FK dependencies. Land in the **same PR as BE-CR-16** (strong Drizzle schema type coupling) as part of the monolithic batch release. Sequence after DB-CR-01 (as 0013; DB-CR-01 is 0012 on the Sprint-5 0011 high-water mark, DB-CR-02 is cancelled).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | BE1   | 🟢 Minor   | 0.2d |

**TOTAL DB: 3 cards (2 active, DB-CR-02 cancelled) — 0.5d (4 Hours)**

---

### Database Detail

<details>
<summary><b>DB-CR-01</b> — pg_trgm GIN Indexes</summary>

**Context:** `ILIKE '%...%'` queries on large tables (Done: 500K-1M rows) force Sequential Scans. GIN trigram indexes make ILIKE automatically use index scans.

**Task:** Follow the `add-drizzle-migration` skill.

1. Prerequisite — **already satisfied, no open question**: PostgreSQL is pinned to `postgres:16-alpine` in every environment (`deploy/{dev,test,prod}/docker-compose.db.yml`, root `docker-compose.yml`, `.github/workflows/ci.yml`). PG 16 ≥ 13, so `pg_trgm` is a _trusted_ extension installable by the (non-superuser) DB owner; and `terral_user` owns the DB (`CREATE DATABASE ... OWNER terral_user` in `DEPLOYMENT_PLAN.md`), so the CREATE privilege is satisfied. No superuser needed.
2. Run `CREATE EXTENSION IF NOT EXISTS pg_trgm`. Drizzle genuinely can't declare the **extension** (no primitive; not represented in the snapshot) — it must be a hand-added line in the generated SQL (skill exception) and **will be lost on any regenerate**, including the skill's own conflict-recovery `rm …sql && db:generate`. (Note: Drizzle _can_ declare GIN + `gin_trgm_ops` + expression + `.concurrently()` indexes — the extension is the only genuine API gap; the `CONCURRENTLY` blocker below is the in-transaction migrator, not Drizzle.)
3. Create GIN indexes (`gin_trgm_ops`) on 8 target columns: `work_orders` (work_order_number, display_number, delivery_note_number, delivery_order_number) + `customers.name` + `locations.name` **(backs Location master search + the WO Ongoing/Ready location search in BE-CR-23)** + `vehicles.plate_number` + `drivers.name`. All 8 columns are confirmed present in the Drizzle schema (`workOrders` table in `db/schema/work-orders.ts`, and `customers`, `locations`, `vehicles`, `drivers` tables in `db/schema/master.ts`); none has a GIN index today (of these, **six** carry a btree unique/index — `work_order_number`, `delivery_note_number`, `delivery_order_number`, `locations.name`, `vehicles.plate_number`, `drivers.name`; only `display_number` and `customers.name` currently have no index at all). Index `plate_number` as an expression index on the **exact canonical predicate pinned in BE-CR-04 step 3: `replace(plate_number, ' ', '')`** (all lowercase, no `lower()`/`upper()` wrapper) — a raw-column index won't be used. **Hard AC — byte-match the predicate:** the index expression must be character-for-character identical to that string. The planner ignores an expression index whose expression differs by even a `lower()`/`upper()` wrapper; do **not** add case-wrapping here, because BE-CR-04 intentionally omits it (tokens are pre-lowercased and `ILIKE` over `gin_trgm_ops` is already case-insensitive). Declare it in Drizzle as `index("<name>").using("gin", sql\`replace(${vehicles.plateNumber}, ' ', '') gin_trgm_ops\`)`. Ship the index expression and the BE-CR-04 predicate in the same release and verify with `EXPLAIN (ANALYZE)` that the plate/Done-tab search shows an **index scan** (not a seq scan) before shipping.
4. Plain `CREATE INDEX` locks writes on the 500K–1M-row tables, and `CREATE INDEX CONCURRENTLY` can't run through `db:migrate` (the Drizzle migrator wraps the whole statement loop in one transaction — confirmed in `drizzle-orm/pg-core/dialect.js`). So on prod, in this exact order: **(a)** run `CREATE EXTENSION IF NOT EXISTS pg_trgm` **manually first** — `gin_trgm_ops` doesn't exist until the extension is installed, so an out-of-band `CONCURRENTLY` build attempted before this errors with _"operator class gin_trgm_ops does not exist"_ (fail-fast, no outage, but it stalls the runbook); the extension create is lock-light and instant. **(b)** build the indexes **out-of-band** with `CONCURRENTLY`. **(c)** later, the migrate step re-runs both the extension line and the `CREATE INDEX`es as no-ops via `IF NOT EXISTS`. To make (c) a no-op, hand-edit the generated SQL to add `IF NOT EXISTS` on each `CREATE INDEX` so the schema-declared indexes don't collide with the ones already built — Drizzle emits no `IF NOT EXISTS` itself (no `ifNotExists` option, no precedent), so this is a **manual SQL edit lost on regenerate**, same as the extension line. **`IF NOT EXISTS` keys on the index _name_ — the out-of-band `CONCURRENTLY` index MUST be created with the exact name Drizzle generates for that column. Read the generated `.sql` first to get each index name, then build out-of-band under that same name.** If the out-of-band name differs, `CREATE INDEX IF NOT EXISTS <drizzle_name>` finds no match and fires a plain in-transaction, write-locking `CREATE INDEX` on the 500K–1M-row table during the migrate step — the exact outage this step exists to avoid. Alternatively schedule a maintenance window. Don't ship a bare in-transaction `CREATE INDEX`.
5. One `db:generate` per PR — rebase first. **Migration-sequence collision (confirmed):** DB-CR-01, DB-CR-03, **and BE-CR-12** (`order_date_set_at`) all target the next number (**0012**; current high-water mark is `0011_add_reporting_index` in `meta/_journal.json`, added by Sprint 5) and all mutate `meta/_journal.json` (**DB-CR-02 is cancelled** and drops out of this contention). Only one generates per merge. **Fixed order: land DB-CR-01 first**, then DB-CR-03 — the later card rebases + regenerates onto the new high-water mark. This ordering is deliberate because DB-CR-01 carries hand-added SQL (see step 6) that a regenerate would wipe, so it must not be the card forced to regenerate.
6. **Manual-SQL re-application is mandatory after every regenerate.** Both the `CREATE EXTENSION IF NOT EXISTS pg_trgm` line (step 2) and the `IF NOT EXISTS` edits on each `CREATE INDEX` (step 4) are hand-edits to generated SQL — they are wiped by any `db:generate`, including the skill's conflict-recovery `rm …sql && db:generate` (`add-drizzle-migration` SKILL.md flags editing generated SQL as an anti-pattern). Per the fixed order in step 5 DB-CR-01 should not need to regenerate, but if it does: re-apply both hand-edits by hand and re-verify before merge. **List this deviation explicitly in the PR body** (extension line + per-index `IF NOT EXISTS`, and why the skill's no-edit rule is being knowingly broken).
7. **Deploy with BE-CR-04 (hard blocker):** the expression index is dead weight until BE-CR-04's `REPLACE` predicate is live, and BE-CR-04's plate/Done-tab search seq-scans 500K–1M rows until this index exists. Ship both in the same release. The change is purely additive (one extension + seven indexes, no column drop or data mutation), so it is safe for a mixed old/new pod fleet during the rolling deploy.

</details>

<details>
<summary><b>DB-CR-02</b> — Clean Up Data "Satuan" — <b>CANCELLED</b></summary>

**Status: CANCELLED** (see **BE-CR-02**). The original premise — that removing the `"unit"` type from the shared schema turns existing `type = 'unit'` category rows into stale, Zod-breaking data that must be hard-deleted — no longer holds: the `"unit"`/`"Satuan"` category type is being **kept**, so those rows remain valid, referenced data. There is nothing to clean up.

**Do not implement.** No pre-flight query, no custom data migration, no `DELETE FROM "categories" WHERE "type" = 'unit'`.

**Downstream effect on migration sequencing:** DB-CR-02 no longer claims a migration number. The slot previously reserved here is freed — **DB-CR-03** now sequences as **0013**, immediately after **DB-CR-01** (0012, on the Sprint-5 `0011_add_reporting_index` high-water mark). Update any card that referenced "after DB-CR-01 and DB-CR-02" to just "after DB-CR-01".

</details>

<details>
<summary><b>DB-CR-03</b> — Drop Completion Date Column</summary>

**Context:** The `completion_date` column in the `work_order_volumes` table is `date NOT NULL` without a default (`src/db/schema/work-orders.ts` in `workOrderVolumes` table definition). No index or FK depends on it (the table's only index is `ux_work_order_volumes_work_order_id` on `work_order_id`), so it is a clean drop. Data loss is intended as the timestamp is replaced by `completed_at`.

**Task:** Follow the `add-drizzle-migration` skill (remove field from schema → `bun run db:generate`); precedent for a generated `DROP COLUMN` is `src/db/migrations/0004_drop_customer_address_contact.sql`.

1. In `src/db/schema/work-orders.ts`, delete `completionDate: date("completion_date").notNull()` from `workOrderVolumes`.
2. Run `bun run db:generate` to generate the migration file (e.g. `src/db/migrations/0013_drop_completion_date.sql`):
   ```sql
   ALTER TABLE "work_order_volumes" DROP COLUMN "completion_date";
   ```
3. **Same-PR Coupling with BE-CR-16:** Removing `completionDate` from the Drizzle schema immediately breaks query/service references at `bun run type-check`. Land this migration **and** BE-CR-16's code clean-up in the **same PR**.
4. **Migration Sequence:** Sequence after **DB-CR-01** (0012) as migration **0013** (high-water mark is `0011_add_reporting_index` from Sprint 5; **DB-CR-02** is cancelled). Deploy as part of the monolithic batch release image; `docker compose exec app bun dist/db/migrate.js` executes upon deployment.

</details>

---

## Overall Total

| Discipline       | Tasks | Workload                        |
| :--------------- | :---- | :------------------------------ |
| **Frontend**     | 28    | 17.3 Working Days (138.4 Hours) |
| **Backend + DB** | 29    | 17.5 Working Days (140.0 Hours) |

**Estimated Release: ~17.5 Working Days (~3.5 Calendar Weeks)**

> Timeline determined by the longest workload (BE + DB), not summed — since 1 FE and 1 BE work in parallel.
