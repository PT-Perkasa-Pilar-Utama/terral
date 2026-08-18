# Task Breakdown — UAT Feedback

**Version:** CR-1.0.0
**Date:** 2026-08-18
**Status:** Active

---

## How to Use This Document

The table below is a concise list for the sprint board. Each task has a **Detail** section (click `▶`) below the table containing full context, PM decisions, expectations, and technical guidance.

**Tasks are ordered by dependency** — prerequisite tasks always appear higher. Work from top to bottom.

Columns:

- **Card ID**: identifier for branch names and commits. Format `<BE|FE|DB>-CR-<NN>`.
- **PM Card Title**: short title for the sprint board.
- **Task Description**: developer instructions (2-5 sentences).
- **Owner**: assigned role.
- **Difficulty**: 🔴 Major / 🟢 Minor.
- **Est**: estimated developer-days.

## Estimation Summary

Assumption: 1 Working Day = 8 Hours, Monday–Friday.

- **Frontend (FE):** 14.9 Working Days (119 Hours) — 23 Tasks
- **Backend (BE):** 15.4 Working Days (123.5 Hours) — 21 Tasks
- **Database (DB):** 0.8 Working Days (6.5 Hours) — 3 Tasks

> **Timeline (Parallel 1 FE & 1 BE):** ~16.2 Working Days (3-4 Calendar Weeks), determined by the longest workload (BE + DB).

---

## Backend (BE) Tasks

| Card ID      | PM Card Title                        | Task Description                                                                                                                                                                                                                                                                                                                                                                                                    | Owner | Difficulty | Est  |
| :----------- | :----------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :---- | :--------- | :--- |
| **BE-CR-01** | **Record Submitted At Time**         | Add the `submitted_at` field to the SPK list and detail response schemas. Include the `submittedAt` column in the select object across 2 separate query files (list + detail). Follow the pattern of the existing `completed_at` field.                                                                                                                                                                             | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-02** | **Remove Satuan from System**        | Remove the `"unit"` type from the shared schema `packages/shared/src/category.ts` and all related constants. Trace through all Backend services (Create, Update, List, Template, Import, Export Category) and seed scripts. For Material Import: remove the "Satuan Standar" column from the Excel template, replace with auto-derive logic (Trucking → RIT, others → ton).                                         | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-03** | **Cascade Cache Invalidation**       | Build a centralized cache relationship map: Category → [Supplier, Customer, Material, Vehicle, Travel Allowance Rate]; Supplier → [Vehicle]; Location → [Travel Allowance Rate]. Call `invalidateCacheNamespace` cross-module in each parent entity's Update AND Import services. Follow the existing fail-silent pattern — don't let cache failures abort the main transaction.                                    | BE1   | 🔴 Major   | 1.5d |
| **BE-CR-04** | **Advanced Tokenized Search**        | Create a `tokenizeSearch()` utility in `src/lib/utils.ts`. Modify all `findXxx` queries — each token → OR across all columns, inter-token → AND. Plate number: strip spaces with `REPLACE(…, ' ', '')`. Done tab SPK: search box limited to `work_orders` columns only; add `vehicle_id`/`driver_id` params for FK dropdown filters. Scope: 8 master-data queries + work-order list + voucher-redemptions.          | BE1   | 🔴 Major   | 1.5d |
| **BE-CR-05** | **Single-Session Enforcement**       | In the Login service, call the existing session invalidation function (same as Force Logout) to clear old JTIs before saving the new session JTI. Don't rebuild the JTI/Redis/middleware mechanism — it already exists. Ensure Silent Token Refresh on the same session doesn't trigger invalidation.                                                                                                               | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-06** | **Soft Delete Normalization**        | Audit all JOIN points to Master Data that return names/codes: WO list/detail, Print PDF SPK (separate query), Print/Redemption History Voucher, Audit Trail labels. Apply the suffix cleaner only to affected fields per entity (code for Customer/Material, plate number for Vehicle, code+name for Driver/Supplier). Consider centralizing this logic to prevent recurring bugs.                                  | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-07** | **Sidebar Qty Badge**                | Create a new endpoint `GET /work-orders/summary-counts` — aggregate `COUNT` query per status (ongoing, ready_to_process). Follow the standard per-endpoint folder structure. RBAC same as the SPK list endpoint. No Redis cache integration.                                                                                                                                                                        | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-08** | **Lock SPK Date (No Backdate)**      | Add validation in the Create SPK schema rejecting `order_date` other than today WIB (use the existing WIB timezone utility used by the daily counter). In the Update SPK field permission matrix, remove `order_date` from fieldman_1 (Ongoing) and fieldman_2 (Ready). Super Admin can edit freely without backdate restrictions. **Coordinate with** BE-CR-09.                                                    | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-09** | **Fieldman ACL Permissions**         | Remove `order_date` + `has_travel_allowance` from fieldman_1's whitelist (Ongoing). Remove `order_date` from fieldman_2's whitelist (Ready). For DO Number (fieldman_2): **create a local copy** of the permission list — don't mutate the shared Set directly (permanent security hole risk). Check if `delivery_order_number` is currently empty → allow in the local copy. **Coordinate with** BE-CR-08.         | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-10** | **Read-Only UJ Tambahan**            | Verification + hardening task. This field is already rejected by the authorization gate in all conditions. Write tests to prove it. Consider removing the field from the validation input schema and cleaning up dead code that's never executed.                                                                                                                                                                   | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-11** | **Fix OrderType Prefix Leak**        | Remove the fallback concatenation logic `orderType + vehicleType + number` in the SPK print service. Force using the raw `work_order_number` in all statuses. Consider also changing the pattern in the Ongoing list table to not depend on backend guarantees.                                                                                                                                                     | BE1   | 🟢 Minor   | 0.3d |
| **BE-CR-12** | **SPK List Table Columns**           | Add Driver JOIN to the SPK list query. Remove `order_type` from the list response schema. Include `completed_at` and `submitted_at` (**BE-CR-01**). Add a new timestamp column for "when order_date was last set" — populate from `created_at` for existing data, update only when order_date changes in the Update SPK service. Provide a combined date+time value in the list response. **Depends on:** BE-CR-01. | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-13** | **Table Sorting (Global)**           | Master Data: add optional `sortBy` (enum whitelist) + `sortOrder` params to each module's query schema; make query builders dynamic + stable sort. SPK: upgrade validation from free string to explicit enum. Expand column mapping (add delivery note number). Done tab: reject/ignore sort on relation columns at the backend level — don't rely on UI only. **Depends on:** BE-CR-12 (Driver column).            | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-14** | **Audit Trail Adjustments**          | Add `sortBy` (4 columns: Record ID, User, Field Changed, Timeline) and `sortOrder` to the query schema. Timeline + User → dynamic ORDER BY in SQL. Record ID + Field Changed → application-level sort after diff/label. Don't change the export endpoint's default sort.                                                                                                                                            | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-15** | **Bulk Delete Master Data**          | Create a `POST /bulk-delete` endpoint in each Master Data module except `users`. Reuse the existing per-entity delete logic (including audit log + code release) in a loop within a single `db.transaction()`. Invalidate cache after commit. RBAC same as single-item delete. **Depends on:** BE-CR-03 (cascade cache).                                                                                            | BE1   | 🔴 Major   | 1.0d |
| **BE-CR-16** | **Drop SPK Completion Date**         | Clean up **all** references to `completion_date`/`completionDate` in Backend: every SPK Zod schema, every query/repository, every service. Update the Audit Trail label map. Actual DB migration in **DB-CR-03**. **Depends on:** BE-CR-12 (replacement completion date source must be active first).                                                                                                               | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-17** | **Manual Voucher Redemption**        | Change prefix "V-" → "VCH-" in the voucher label formatter function (1 location, already centralized). Use the first 8 hex characters of the `id` UUID as the Voucher Code — print on physical receipt. Create an endpoint/logic for redeem accepting Voucher Code as alternative with the same row lock + status check. Add redemption method indicator (QR vs manual) to the audit log.                           | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-18** | **Auto-Invalidate Vouchers on Done** | In `process.service.ts`, within the same transaction as the Done status change: fetch all `active` vouchers for the SPK (both primary + additional types), call the existing per-row invalidation function from `voucher-reprint.service.ts` (with row lock + audit log). Don't create a separate bulk update query. Already `redeemed` vouchers remain unchanged.                                                  | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-19** | **Reprint Archive API**              | Build archive print capability in both modules (Voucher UJ and Additional UJ) via a shared utility function. Render PDF from historical data without any DB mutation. Add "ARCHIVE"/"ALREADY REDEEMED" marker text to the template. RBAC: `fieldman_1` + `super_admin`. The regular reprint endpoint (which rejects non-active) remains unchanged.                                                                  | BE1   | 🟢 Minor   | 0.5d |
| **BE-CR-20** | **Editable Code ID (Gap Filling)**   | Add an optional code field to the Create and Update schemas for Customer/Supplier. Validate the number against the next roller value — reject if `>=` next code. Catch active code duplicates as a clear domain error (not raw DB error). The delete mechanism already mutates deleted row codes, so duplication checks only need active rows.                                                                      | BE1   | 🔴 Major   | 0.8d |
| **BE-CR-21** | **Generate PDF SPK**                 | Add real PDF file generation capability for SPK and Voucher documents. Consider using existing HTML render via headless browser on the server — **verify Bun compatibility first** before choosing a library. New endpoint separate from existing HTML endpoint. Don't modify the existing HTML print endpoint.                                                                                                     | BE1   | 🔴 Major   | 1.0d |

**TOTAL BE: 21 Tasks — 15.4d (123.5 Hours)**

---

### Backend Detail

<details>
<summary><b>BE-CR-01</b> — Record Submitted At Time</summary>

**Decision:** The `submitted_at` column is exposed to the API so Frontend can display when Fieldman 2 completed Section I.

**Expectation:** SPK list and detail API responses include the `submitted_at` field (nullable, only populated after the Complete action). This field becomes the source for the "Completion Date" column in the Ready to Process tab (**FE-CR-17**).

**Task:** Add the field to SPK list and detail response schemas. Include the `submittedAt` column in the select object across 2 separate query files (list: `work-order-list.queries.ts`, detail: SPK detail query). Follow the pattern of the existing `completed_at` field in the detail schema.

</details>

<details>
<summary><b>BE-CR-02</b> — Remove Satuan from System</summary>

**Decision:** The Master Category type "Unit"/"Satuan" is completely removed. The Satuan column in the Material Excel template is also removed.

**Expectation:** The "unit" type no longer appears in forms, API validation, Excel dropdowns, exports, or seed data. The Material Import Excel template has no "Satuan Standar" column — auto-derived instead (Trucking → RIT, others → ton).

**Task:**

1. Remove `"unit"` from `categoryTypeSchema` and `CATEGORY_TYPES` in `packages/shared/src/category.ts` — check all related arrays/objects.
2. Trace through **all** services: Create, Update, List, Template (dropdown), Import, Export Category.
3. Update seed script to not create "unit" type data.
4. In `materials-import.service.ts`: remove "Satuan Standar" read logic, replace with auto-derive. In `materials-template.service.ts`: remove the header + dropdown validation column.
</details>

<details>
<summary><b>BE-CR-03</b> — Cascade Cache Invalidation</summary>

**Context:** Editing a Category/Supplier/Location name → child tables that JOIN still show the old name until the Redis cache 60s TTL expires. Same bug occurs after bulk Import.

**Decision:** Fixed comprehensively with Cascade Cache Invalidation — every parent entity mutation clears the cache for all related child tables.

**Expectation:** Reloading a child page immediately shows updated data, without waiting for TTL. Cache invalidation failures don't abort the main transaction.

**Task:** Relationship map (verified from Drizzle schema):

- Category → `mdcache:customers:*`, `materials`, `suppliers`, `vehicles`, `travel-allowance-rates`
- Supplier → `mdcache:vehicles:*`
- Location → `mdcache:travel-allowance-rates:*`

Store this map in a single centralized location. Call `invalidateCacheNamespace` cross-module in the Update **and** Import services for parent entities. Follow the existing fail-silent pattern.

</details>

<details>
<summary><b>BE-CR-04</b> — Advanced Tokenized Search</summary>

**Context:** All Drizzle queries use `ilike(column, '%full_query%')` — multi-word searches, plate numbers without spaces, and reversed word order don't match.

**Decision:** All search (Master Data, SPK, Autocomplete) upgraded to per-word tokenization across columns. Done tab restricted to non-JOIN columns + separate FK dropdown filters. Install `pg_trgm` GIN indexes.

**Expectation:** "Budi Hino" → split into `["Budi","Hino"]`, each token OR across all columns, inter-token AND. "b ah" vs "B 9888 AH" matches (strip spaces). Done tab: search box limited to `work_orders` columns; Customer/Plate/Driver via UUID FK dropdown filter.

**Task:**

1. Create `tokenizeSearch(query)` in `src/lib/utils.ts` — split on spaces, discard empty, lowercase.
2. Scope: `master-data-repository-impl/*.queries.ts` (8 findXxx), `work-order-list.queries.ts`, `master-data.repository.ts` (findAvailableVehicles/Drivers), `voucher-redemptions.queries.ts`.
3. Plate number special case: `REPLACE(plate_number, ' ', '')`.
4. Done tab: (A) search box limited to `workOrderNumber`, `displayNumber`, `deliveryNoteNumber`, `deliveryOrderNumber`. (B) Add optional `vehicle_id`, `driver_id` params to `FindWorkOrdersParams` (`customer_id` param already exists) — apply `eq()` exact match.
5. GIN index migration in **DB-CR-01**.
</details>

<details>
<summary><b>BE-CR-05</b> — Single-Session Enforcement</summary>

**Context:** Logging in on a new device doesn't invalidate the old device's session. Session tracking infrastructure (JTI + Redis Set + blacklist) already exists and is used by the admin Force Logout feature.

**Decision:** 1 account = 1 active session. New login → old session is auto-logged-out.

**Expectation:** Logging in on Device B → Device A is immediately rejected on its next request. Device B can still silent refresh multiple times without getting logged out.

**Task:** In the Login service, call the existing session invalidation function (same as Force Logout) before saving the new session JTI. Order: invalidate old session → save new JTI. Don't rebuild the JTI/Redis/middleware mechanism. Ensure the refresh flow (which generates a new access token JTI) doesn't trigger session invalidation — refresh is not a new login.

</details>

<details>
<summary><b>BE-CR-06</b> — Soft Delete Normalization</summary>

**Context:** Soft-deleted Master Data names/codes appear with a weird hash suffix (e.g., "PT ABC_khbsxudw") in SPK, Voucher, Print PDF, Audit Trail. The suffix cleaner function exists but is only called in the Master Data module, not in other modules.

**Decision:** Fixed comprehensively across all modules.

**Expectation:** All places displaying Master Data names/codes from relations show clean names without the hash suffix, even when the source data has been soft-deleted.

**Task:** Audit all JOIN points:

- WO list + detail, Print PDF SPK (query **separate** from Detail SPK), Print + Redemption History Voucher (Driver name, Vehicle plate, destination Location, recipient), Audit Trail labels.
- Affected fields per entity: code (Customer/Material), plate number (Vehicle), code+name (Driver/Supplier). Don't blindly wrap all fields.
- Consider centralizing this logic (e.g., transform at the repository level) so new modules don't easily miss it.
</details>

<details>
<summary><b>BE-CR-07</b> — Sidebar Qty Badge</summary>

**Decision:** A lightweight endpoint is created for SPK Ongoing and Ready counts.

**Expectation:** A single endpoint returns `{ ongoing: number, ready_to_process: number }`. Lightweight query — pure COUNT, not fetching all rows.

**Task:** Create a new endpoint in the SPK module, following the standard per-endpoint folder structure. Query: `SELECT status, COUNT(*) FROM work_orders WHERE status IN ('ongoing', 'ready_to_process') GROUP BY status`. RBAC same as the SPK list endpoint. No Redis cache (SPK module doesn't have a cache convention).

</details>

<details>
<summary><b>BE-CR-08</b> — Lock SPK Date (No Backdate)</summary>

**Decision:** SPK Date is locked to today on Create. Only Super Admin can edit order_date (via Edit SPK) without backdate restrictions.

**Expectation:** Create SPK API rejects order_date other than today WIB. Fieldman cannot edit order_date anywhere.

**Task:** Add validation in the Create schema: calculate "today" using the existing WIB timezone utility (used by the daily SPK number counter). In the Update SPK field permission matrix, remove `order_date` from fieldman_1 (Ongoing) and fieldman_2 (Ready). Super Admin can edit without backdate validation. **Coordinate with** BE-CR-09 which touches the same matrix.

</details>

<details>
<summary><b>BE-CR-09</b> — Fieldman ACL Permissions</summary>

**Context:** 3 security holes in the permission matrix + 1 dynamic ACL requirement for DO Number for fieldman_2.

**Decision:** Revoke access for 3 fields. Fieldman 2 can fill DO once (if still empty), then it locks.

**Expectation:** Field permission matrix rejects mutation of 3 fields in the wrong role/status combinations. DO Number: fieldman_2 can fill if empty, rejected if already filled — enforced at the backend, not just UI.

**Task:**

1. Remove `order_date` + `has_travel_allowance` from fieldman_1's whitelist (Ongoing).
2. Remove `order_date` from fieldman_2's whitelist (Ready).
3. DO Number: **MUST create a local copy** of the permission list before adding exceptions. The `EDITABLE_FIELDS` matrix is a single module-level object (same reference for the entire server process lifetime). Direct mutation → permanent security hole. Check the current SPK's `delivery_order_number`, if empty → allow in the local copy.
4. DO Number audit log is automatic — the existing diff mechanism already covers this field.
</details>

<details>
<summary><b>BE-CR-10</b> — Read-Only UJ Tambahan</summary>

**Context:** The field is already rejected by the authorization gate in all conditions (not in any whitelist). But the Zod input schema still accepts it, and dead handling code remains.

**Decision:** Locked completely from mutation, purely informational.

**Task:** Write/complete tests: Update SPK with Additional Travel Allowance payload must be rejected in all role/status combinations. Remove the field from the Update SPK validation input schema. Clean up dead mutation handling code.

</details>

<details>
<summary><b>BE-CR-11</b> — Fix OrderType Prefix Leak on Print</summary>

**Context:** The SPK print module has fallback logic that concatenates `orderType + vehicleType + number` when `display_number` is empty (always empty in non-Done status). The internal prefix codes `TO/TM/EXT/INT` get printed on every SPK handed to drivers.

**Decision:** The "No Action Needed" decision is reversed — the print module must be fixed.

**Task:** Remove the fallback concatenation logic in the SPK print service. Force always using the raw `work_order_number` (format `YYMMDD-XXXX`). Also consider changing the pattern in the Ongoing list table to not depend on backend guarantees (follow the Ready table pattern which is already structurally safe).

</details>

<details>
<summary><b>BE-CR-12</b> — SPK List Table Columns</summary>

**Context:** SPK list query doesn't JOIN Driver, still returns `order_type`, doesn't return `completed_at`/`submitted_at`. The "SPK Date (Time)" column needs a timestamp source specific to order_date changes (not the generic `updated_at`).

**Decision:** Column layout adjusted to match feedback exactly. Driver JOIN added. SPK Date uses a specific timestamp.

**Expectation:** SPK list API returns Driver name, `completed_at`, `submitted_at`, combined date+time value for order_date. `order_type` field is no longer returned.

**Task:**

1. Add Driver JOIN to the SPK list query (follow the existing Customer/Vehicle JOIN pattern).
2. Remove `order_type` from the list response schema.
3. Include `completed_at` (source for Completion Date in Done tab) and `submitted_at` from **BE-CR-01** (source for Completion Date in Ready tab).
4. Add a new timestamp column (nullable, additive migration) specifically for "when order_date was set". Populate from `created_at` when SPK is created. Update the value **only** at the code point that detects `order_date` changes during Update SPK (same point as the audit log for this field). Existing data: populate from `created_at` via migration.
5. Provide combined date+time value in the list response — ready for FE to use without client-side composition.
</details>

<details>
<summary><b>BE-CR-13</b> — Table Sorting (Global)</summary>

**Context:** Master Data: sort is hardcoded. SPK: sort whitelist only 3 columns, validation accepts free strings. Needs stable sort and Done tab performance protection.

**Decision:** Master Data: all columns sortable. SPK Ongoing/Ready: all columns. SPK Done: only No. SPK, No. SJ, Date. Relation columns locked in Done.

**Task:**

1. **Master Data**: add optional `sortBy` (enum whitelist) + `sortOrder` params to each module's query schema. Make `findXxx` query builders dynamic — name-to-column mapping + stable sort (fallback to ID/Code).
2. **SPK**: upgrade validation from free string to explicit enum. Expand column mapping: Customer, Plate Number, Delivery Note Number. The Driver column (from **BE-CR-12**) is intentionally not mapped in the Done context.
3. **Done tab enforcement**: if status = done, reject/ignore sort on columns other than No. SPK, No. SJ, Date — at the backend level, not just UI.
</details>

<details>
<summary><b>BE-CR-14</b> — Audit Trail Adjustments</summary>

**Context:** Audit Trail API has no sort params. Current FE sort is client-side only (20 rendered rows). System fetches 10,000 rows, diffs JSON, then slices per page.

**Decision:** 10,000 row limit accepted. Sort on all columns except Old Value and New Value.

**Task:**

1. Add `sortBy` (enum: `record_id`, `user`, `field_changed`, `timeline`) + `sortOrder` to the query schema.
2. `timeline` (plain column) + `user` (JOIN users): dynamic ORDER BY in SQL.
3. `record_id` + `field_changed` (labels built from JSON): application-level sort after diff/label, before page slicing.
4. Don't provide sort for Old/New Value.
5. Export endpoint: fallback to default `created_at DESC` if sort params are not sent.
</details>

<details>
<summary><b>BE-CR-15</b> — Bulk Delete Master Data</summary>

**Decision:** `POST /bulk-delete` endpoint in each Master Data module except `users`. Atomic process (single transaction) + audit log per entity.

**Task:** Create a new `POST /bulk-delete` endpoint in each module (except users). Validate payload `{ ids: z.array(z.string()) }`. In the service: reuse the existing per-entity delete logic (including side effects: Material code release, audit log per row) in a loop within a single `db.transaction()`. If any ID is invalid → abort entirely. Invalidate cache after commit. RBAC same as single-item delete.

</details>

<details>
<summary><b>BE-CR-16</b> — Drop SPK Completion Date</summary>

**Context:** The `completion_date` field is spread across 3 Zod schemas, 3 queries/repositories, 3 services, + the Audit Trail label map. The DB column is NOT NULL without a default.

**Decision:** Completely removed — its function is replaced by automatic timestamps.

**Task:** Clean up **all** references to `completion_date`/`completionDate` in Backend: every SPK Zod schema, every query/repository, every service. Update the Audit Trail label map. DB migration (drop column) in **DB-CR-03**. **Deploy code first, then migration.** Work on this AFTER **BE-CR-12** replaces the Completion Date source.

</details>

<details>
<summary><b>BE-CR-17</b> — Manual Voucher Redemption</summary>

**Context:** No voucher code column in DB — only `qrToken` with HMAC. The voucher `id` column is already a random UUID (cryptographically random). The label formatter "V-<SPK number>" is already centralized in 1 shared function.

**Decision:** 2 separate identities: "Voucher No." (display label, `VCH-<SPK number>`) vs "Voucher Code" (redeem credential, 8 chars from UUID).

**Task:**

1. Change prefix "V-" → "VCH-" in the label formatter function (1 location).
2. Voucher Code: take the first 8 hex characters from `id` (natural boundary before UUID hyphen). Uppercase on receipt, case-insensitive matching.
3. Print Voucher Code as text on physical receipt (currently only has QR image).
4. Create endpoint/logic for redeem accepting Voucher Code: security validation equivalent to the QR path (row lock + status check). Add defense against code snippet collisions.
5. **Required:** redemption method indicator (QR vs manual) in the audit log.
6. **Consider:** rate limiting.
</details>

<details>
<summary><b>BE-CR-18</b> — Auto-Invalidate Vouchers on Done</summary>

**Context:** `process.service.ts` doesn't touch the voucher table when SPK becomes Done. Active vouchers can still be redeemed after the SPK is closed. The per-row invalidation pattern (row lock + audit log) already exists in the reprint module.

**Decision:** All active vouchers (primary + additional) are automatically invalidated when SPK → Done.

**Task:** In `process.service.ts`, within the same transaction block: fetch the list of `active` vouchers for the SPK (both types), call the existing per-row invalidation function from `voucher-reprint.service.ts` (with row lock + audit log). Don't create a separate bulk update query. Already `redeemed` vouchers are not modified. No cache invalidation needed — the voucher module doesn't have Redis cache.

</details>

<details>
<summary><b>BE-CR-19</b> — Reprint Archive API</summary>

**Context:** Voucher UJ (primary) and Additional UJ are 2 completely separate backend modules. The current print template always shows QR without checking status — archived redeemed vouchers still show a "scannable" QR (but it would fail).

**Decision:** Print button remains clickable for redeemed/invalidated vouchers — purely for archival, no DB mutation. PDF gets an "ARCHIVE"/"ALREADY REDEEMED" marker.

**Task:** Build archive print capability in both modules via a shared utility function (don't duplicate logic). Render PDF from historical data without mutation. Skip the `active` status check. Add "ARCHIVE"/"ALREADY REDEEMED" marker text to the template — QR is still displayed. RBAC: `fieldman_1` + `super_admin`. The regular reprint endpoint (which rejects non-active) remains unchanged.

</details>

<details>
<summary><b>BE-CR-20</b> — Editable Code ID (Gap Filling)</summary>

**Context:** Customer/Supplier Code IDs are completely locked. The auto-generate mechanism reads MAX from DB — gaps in the sequence can't be manually patched. The delete mechanism already mutates deleted row codes. The `code` column has a UNIQUE INDEX.

**Decision:** Code ID input in Add & Edit forms. Only allowed to patch gaps (number < next code). Rejects numbers >= the running sequence.

**Task:** Add an optional code field (format `CUSTxxxx`/`SUPPxxxx`) to the Create **and** Update schemas for both modules (this field has never existed in the Create schema). Validation: get the next code from the existing roller function → reject if input number >= next code. Catch active code duplicates as a domain error (not raw DB error). If left empty, auto-generate as usual.

</details>

<details>
<summary><b>BE-CR-21</b> — Generate PDF SPK</summary>

**Context:** The existing SPK/Voucher print endpoint only returns raw HTML for the browser — not a PDF file. No HTML→PDF conversion mechanism exists in the backend.

**Decision:** Auto-download PDF file after successful SPK submission. The existing HTML print flow continues alongside.

**Task:** Add real PDF file generation capability for SPK **and** Voucher documents. Consider using the existing HTML render via headless browser on the server — layout stays consistent. **Verify Bun compatibility** before choosing a library. New endpoint separate from the existing HTML endpoint (don't modify the old one). Filename: `SPK-<work_order_number>-<Date>` and Voucher equivalent.

</details>

---

## Frontend (FE) Tasks

| Card ID      | PM Card Title                       | Task Description                                                                                                                                                                                                                                                                                                                                                                                                                                | Owner | Difficulty | Est  |
| :----------- | :---------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---- | :--------- | :--- |
| **FE-CR-01** | **Silent Token Refresh**            | Modify the 401 handler in `api-client.ts` — don't hard redirect, trigger a silent refresh first. Build a mechanism for a single refresh call even when multiple requests fail simultaneously. Update the in-memory token after successful refresh. Apply consistently to all fetch variants (JSON, text, blob). If refresh fails, redirect to login with return-to page info.                                                                   | FE1   | 🔴 Major   | 1.5d |
| **FE-CR-02** | **Fix First-Keystroke Bug**         | Investigate root cause: likely hydration mismatch or controlled/uncontrolled conflict. Check `"use client"` directives, `autocomplete-field.tsx` line 48 (`useState(initialLabel)` may override inputValue), and the anti-pattern of declaring components inside other component functions. Ensure all first keystrokes are captured without delay across all search boxes and autocompletes.                                                   | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-03** | **Sticky Table Header**             | Add an `isSticky` prop to `TableHeader` in `src/components/table.tsx`. Mirror the sticky pattern from `PageHeader` which already works. Ensure z-index is below PageHeader/Topbar but above data rows. Validate vertical sticky + horizontal scroll interaction. Enable only on Master Data & SPK pages.                                                                                                                                        | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-04** | **Notification Bell Feature**       | Create a client-only notification module following the `local-draft.ts` pattern (not Zustand), wrapped in React Context. Connect to the existing UI shell in `topbar.tsx` — replace the static badge and placeholder dropdown with real data. In the Import Master Data presenter, store the raw `details` array on `InvalidImportDataError`. Build a detail modal that renders an error table per row. Add notification cleanup on `logout()`. | FE1   | 🔴 Major   | 1.5d |
| **FE-CR-05** | **Clear Form & Draft Reset**        | Change the "Batal" button → "Clear" in the Create SPK form. Create a cleanup function that deletes **both** localStorage draft keys (form data + autocomplete labels). Reset the form to defaults without navigation. Change visibility condition so the button stays visible even after draft is saved.                                                                                                                                        | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-06** | **Lock SPK Date (No Backdate)**     | Change label "Tanggal Order" → "Tanggal SPK" in the Create SPK form. Set field to `readOnly` (not `disabled` — disabled makes the form library not send the value on submit) with today WIB as default.                                                                                                                                                                                                                                         | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-07** | **Hide Kode ID Autocomplete**       | Enable the code-hiding prop on the autocomplete component for all 12 invocation points in Create SPK **and** Edit SPK forms (Customer, Origin/Destination Location, Material, Vehicle, Driver). Don't touch the Vehicle modal/Travel Allowance Rate modal which are already correct. No Backend changes needed.                                                                                                                                 | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-08** | **Read-Only UJ Tambahan**           | Remove the visibility condition that restricts the Additional Travel Allowance nominal field to Done status + Super Admin only. Make it always visible in the Edit SPK form regardless of status/role. No need to change edit logic (already `canEdit={false}`). Data is already available from the Detail SPK endpoint.                                                                                                                        | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-09** | **Persist Section III Attachments** | Move the attachment list display recovery function call to run for all SPK statuses, not just Done status. Bug is in a single wrong-scope condition in the Process SPK presenter. No Backend changes needed — files are already correctly stored on the server.                                                                                                                                                                                 | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-10** | **Search Placeholder Fixes**        | Remove the `searchPlaceholder` prop override in `vehicles.view.tsx` and `travel-allowance-rates.view.tsx` — let it fallback to the default. Add a contextual placeholder prop in `work-order-filter-bar.tsx` per SPK tab. **Depends on:** BE-CR-04.                                                                                                                                                                                             | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-11** | **Sidebar Qty Badge**               | Connect the Sidebar to the new Qty endpoint (**BE-CR-07**). Replace the static Ongoing/Ready labels with dynamic ones (e.g., "Ongoing (12)"). Add a periodic refresh mechanism (simple interval). Use local state + manual fetch pattern, not useSWR. **Depends on:** BE-CR-07.                                                                                                                                                                 | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-12** | **Audit Trail Adjustments**         | Add 24h time format to the `formatTimestamp` function. Remove client-side sort — replace so that clicking sort headers adds params to filter state and re-calls the API (**BE-CR-14**). Replace sort headers for Old Value/New Value with plain non-interactive headers. **Depends on:** BE-CR-14.                                                                                                                                              | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-13** | **Fieldman ACL Permissions**        | Remove `order_date` + `has_travel_allowance` from fieldman_1's editable field list (Ongoing). Remove `order_date` from fieldman_2 (Ready). DO Number for fieldman_2: build dynamic permission evaluation that checks if the field is still empty before rendering as editable. **Depends on:** BE-CR-09, BE-CR-08.                                                                                                                              | FE1   | 🟢 Minor   | 0.5d |
| **FE-CR-14** | **SPK Section II & III UI**         | Remove the Completion Date field from Section II form and Detail SPK read-only view. Update form validation schema. Add a red asterisk to mandatory document titles in Section III (via `isRequired` prop on the label component). **Depends on:** FE-CR-17 (Completion Date source must be replaced first).                                                                                                                                    | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-15** | **Editable Code ID**                | Add a new optional Code ID input to the Add & Edit forms for Customer and Supplier. Don't add strict format validation on FE — let Backend (**BE-CR-20**) reject. Display Backend errors near the field. **Depends on:** BE-CR-20.                                                                                                                                                                                                              | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-16** | **Bulk Delete Master Data**         | Add row selection mechanism (checkbox + Select All) to `src/components/table.tsx` via an optional `isSelectable` prop. Apply to all Master Data pages EXCEPT User Management. Connect the Delete action to the bulk-delete endpoint (**BE-CR-15**). Reset selection state after successful operation. **Depends on:** BE-CR-15.                                                                                                                 | FE1   | 🔴 Major   | 1.0d |
| **FE-CR-17** | **SPK List Table Layout**           | Restructure the Ongoing/Ready/Done table columns: No. SPK, No. SJ, Customer, Plate No., Driver, SPK Date (with time), Updated Date (with time) + Completion Date (with time) for Ready/Done. Remove Order Type and Material Name columns. Completion Date for Ready tab from `submitted_at`, Done tab from `completed_at`. SPK Date uses the combined value from **BE-CR-12**. **Depends on:** BE-CR-12, BE-CR-01.                              | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-18** | **Table Sorting (Global)**          | Apply the existing sort header component from `table.tsx` (already used in Audit Trail) across all Master Data and SPK tables. Add local sort state in presenters + forward to API. For Done tab SPK: limit sort headers to No. SPK, No. SJ, and Date — relation columns use plain headers. **Depends on:** FE-CR-17.                                                                                                                           | FE1   | 🔴 Major   | 1.0d |
| **FE-CR-19** | **Reprint Action Buttons**          | Ongoing tab: separate the Cashier menu branch from Super Admin, remove Reprint from Cashier. Ready tab: build new Reprint menu (SPK/UJ/Additional UJ) for Fieldman 1 + Super Admin. Done tab: build new Reprint SPK for Super Admin only. Redeemed vouchers → connect to the archive endpoint (**BE-CR-19**). **Depends on:** BE-CR-19.                                                                                                         | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-20** | **Manual Voucher Redemption**       | Replace the "VCH-" source in the redemption history modal from truncated voucher `id` to the SPK number field (already in the response data). Add a "Voucher Code" input form + Search/Redeem button in the Cashier scanner area as fallback. Distinguish labels: Voucher No. (safe to display) vs Voucher Code (sensitive, don't display back). **Depends on:** BE-CR-17.                                                                      | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-21** | **Action Menu & Link**              | Add an "Edit SPK" option in the Ready tab Action Menu for Super Admin only (don't attach to the fallback shared with Cashier — needs more specific role branching). Loosen the role requirement on the No. SPK link in Ongoing tab — add Fieldman 1, but Cashier remains excluded.                                                                                                                                                              | FE1   | 🟢 Minor   | 0.3d |
| **FE-CR-22** | **Done Tab Dropdown Filters**       | Add a "Filter By" dropdown (Customer/Plate No./Driver) + AutocompleteField next to the Done tab search box. Send FK UUIDs (`customer_id`/`vehicle_id`/`driver_id`) to the SPK list API. Ensure it can be combined with the search box + date range. **Depends on:** BE-CR-04.                                                                                                                                                                   | FE1   | 🔴 Major   | 0.8d |
| **FE-CR-23** | **Auto-Download Print SPK**         | Call the new PDF endpoint (**BE-CR-21**) after successful SPK submission for both documents (SPK + Voucher). Use the Blob download pattern from Master Data module (not raw fetch). Navigate to Ongoing after downloads start. Filename: `SPK-<work_order_number>-<Date>`. Don't modify the existing Print `window.open` logic. **Depends on:** BE-CR-21.                                                                                       | FE1   | 🔴 Major   | 1.0d |

**TOTAL FE: 23 Tasks — 14.9d (119 Hours)**

---

### Frontend Detail

<details>
<summary><b>FE-CR-01</b> — Silent Token Refresh</summary>

**Context:** JWT Access Token expires in 60 minutes. When it expires mid-form, the 401 handler hard redirects to login — form data is lost. The `/auth/refresh` endpoint already exists but is only called on page load, not connected to the 401 handler. This project uses a `fetch()` wrapper, not axios.

**Decision:** Critical UX bug — must be fixed immediately with Silent Token Refresh.

**Expectation:** Any API request hitting 401 → automatic background refresh (1 call even with many simultaneous failed requests) → replay all queued requests. User is not interrupted. If refresh fails, redirect to login with return-to page info.

**Task:**

1. Modify the 401 handler in `api-client.ts` — don't hard redirect, trigger refresh first.
2. Build a queue mechanism: if multiple requests fail simultaneously, only 1 refresh call is executed, others wait for the result.
3. After successful refresh, **update the in-memory token value** (don't just rely on the cookie) before replaying queued requests.
4. Apply consistently to **all** API caller function variants (JSON, text, blob).
5. If refresh fails, redirect to login **with return-to page info** (new feature, didn't exist before).
6. Don't mix this logic with the existing page-load refresh call.
</details>

<details>
<summary><b>FE-CR-02</b> — Fix First-Keystroke Bug</summary>

**Context:** First keystrokes in search boxes/autocomplete often disappear. Most likely scenario: hydration mismatch or controlled/uncontrolled input conflict in Next.js App Router. The debounce pattern in 11 presenters is theoretically not the cause.

**Decision:** Bug must be fixed thoroughly.

**Task:** Investigation steps:

1. Reproduce — type in search box before touching any other element after page load (hydration issue indicator).
2. Check `"use client"` directive in all `.view.tsx` / `.presenter.ts` files that have `useState`/`useEffect`.
3. Check `autocomplete-field.tsx` line 48: `useState(initialLabel)` — if `initialLabel` changes after mount, useEffect at lines 74-76 could override inputValue.
4. Check for anti-pattern: component declarations inside other component functions (unmounts on every re-render).
5. Target files: `master-data-filter-bar.tsx`, `master-data-page.tsx`, `autocomplete-field.tsx`, `input.tsx`, all `*.presenter.ts` with debounce pattern.
</details>

<details>
<summary><b>FE-CR-03</b> — Sticky Table Header</summary>

**Decision:** Sticky header only for Master Data and SPK tables. Small tables left as-is.

**Task:**

1. Add `isSticky?: boolean` prop to `TableHeader` in `src/components/table.tsx`.
2. Mirror the sticky pattern from `PageHeader` (`src/components/page-header.tsx`) — sticks relative to the same `<main>` scroll container.
3. Z-index: below PageHeader/Topbar, above data rows.
4. **CSS Gotcha**: combining horizontal scroll + vertical sticky on the same container can cancel each other out. Validate/adjust the parent `<Table>` container structure which already has `overflow-x-auto`.
5. Enable `isSticky={true}` only on Master Data & SPK pages.
</details>

<details>
<summary><b>FE-CR-04</b> — Notification Bell Feature</summary>

**Context:** The Bell icon in the topbar already exists visually (static badge, placeholder dropdown "Belum ada notifikasi baru"). State `notifOpen`/`toggleNotif` already exists in `topbar.presenter.ts`. This task connects real data to the existing shell.

**Decision:** Stored locally (cleared on logout), real-time, max 3-5 items. Unread status + Mark as Read All. Click → Read + detail modal (priority for Import Master Data).

**Task:**

1. Create a client-only notification module following the `local-draft.ts` pattern (read/write/delete per `user_id`, guard `typeof window === "undefined"`). Wrap in React Context + reducer, **not Zustand**. Schema: `{ id, title, body, details?, type, createdAt, isRead }`.
2. Connect to the UI shell in `topbar.tsx`/`topbar.presenter.ts` — replace the static badge + placeholder dropdown with real data. Add a "Mark all as read" button.
3. In the Import Master Data presenter: on `InvalidImportDataError`, store the raw `details` array (row/column/message) to the notification — don't just use the concatenated string version for toast.
4. Create a detail modal component that renders the `details` as a table when clicked, simultaneously marking it as Read.
5. In `src/hooks/use-auth.tsx`: call the notification cleanup on `logout()`, next to the existing `clearAllDraftsFor(user.id)`.
</details>

<details>
<summary><b>FE-CR-05</b> — Clear Form & Draft Reset</summary>

**Context:** The "Batal" button in the Create SPK form only navigates back, doesn't clear the draft. The button disappears after the draft is saved. Drafts are stored in 2 separate localStorage keys (form data + autocomplete labels).

**Decision:** Button changed to "Clear" — clears form + draft, user stays on the Create SPK page.

**Task:**

1. Create a new cleanup function in the presenter that deletes **both** localStorage keys (follow the cleanup pattern from the Submit flow which already deletes both).
2. Reset the entire form to empty defaults (follow the initial values pattern already used in the presenter).
3. Reset the "has been saved" status to initial state — without navigation.
4. Change label "Batal" → "Clear", connect to the cleanup function.
5. Change visibility condition: remain visible even after draft is saved, hide only after SPK is successfully submitted.
6. Scope: Create SPK form only — Edit SPK has its own separate action button component.
</details>

<details>
<summary><b>FE-CR-06</b> — Lock SPK Date (No Backdate)</summary>

**Decision:** Label → "Tanggal SPK", locked to today, readOnly.

**Task:** Change label "Tanggal Order" → "Tanggal SPK". Set field to `readOnly` (not `disabled` — the form library doesn't send disabled field values on submit). Set default to today WIB (consistent with how the system calculates "today" elsewhere).

</details>

<details>
<summary><b>FE-CR-07</b> — Hide Kode ID Autocomplete</summary>

**Context:** The shared autocomplete component already has a prop to hide codes. Vehicle/Travel Allowance Rate modals already use it. 12 invocation points across 4 SPK form files don't.

**Decision:** All autocompletes in SPK forms have their Code IDs hidden, users can still search by code.

**Task:** Enable the code-hiding prop on **all** 12 invocation points: Create SPK (6 points) + Edit SPK (6 points) — Customer, Origin/Destination Location, Material, Vehicle, Driver in both forms. Don't touch the Vehicle modal (Supplier field) and Travel Allowance Rate modal (Location field) — already correct.

</details>

<details>
<summary><b>FE-CR-08</b> — Read-Only UJ Tambahan</summary>

**Context:** The Additional Travel Allowance nominal field only appears when status is Done + Super Admin. It's already `canEdit={false}` and data is already available from the Detail SPK endpoint.

**Decision:** Shown for all roles/statuses as read-only information.

**Task:** Remove the condition `{status === "done" && userRole === "super_admin" && (...)}` that hides this field. Make it always visible. Don't change edit logic — already locked. If the SPK doesn't have Additional Travel Allowance, display with empty/zero value (not hidden).

</details>

<details>
<summary><b>FE-CR-09</b> — Persist Section III Attachments</summary>

**Context:** Files uploaded in Section III are already correctly stored permanently on the server + database as soon as they're selected. Bug is purely in FE: the attachment list display recovery function is only called for Done status — for other statuses, UI always starts empty.

**Decision:** Attachments are always displayed regardless of SPK status.

**Task:** Find the point in the Process SPK presenter that calls the attachment list display recovery — currently only in the Done status branch. Move/duplicate it to run for all statuses, whenever the attachment data from the detail SPK response contains items. No Backend changes needed.

</details>

<details>
<summary><b>FE-CR-10</b> — Search Placeholder Fixes</summary>

**Decision:** Search placeholders adjusted to reflect actual search capabilities.

**Task:** Remove the `searchPlaceholder` prop override in `vehicles.view.tsx` and `travel-allowance-rates.view.tsx` — fallback to the default "Cari di sini…" from `master-data-filter-bar.tsx`. For SPK: add a `placeholder` prop to `FilterBar` in `work-order-filter-bar.tsx` — Ongoing/Ready: "Cari data SPK…", Done: "Cari No. SPK, DO, atau Surat Jalan…".

</details>

<details>
<summary><b>FE-CR-11</b> — Sidebar Qty Badge</summary>

**Context:** Sidebar Ongoing/Ready labels are currently static. No dynamic data fetching pattern exists in the Sidebar component (this is the first precedent).

**Decision:** Qty numbers shown on Sidebar menu labels.

**Task:** Connect the Sidebar to the **BE-CR-07** endpoint — use local state + manual fetch pattern (**not** useSWR). Replace static labels with `Ongoing (${count})`. Add a periodic refresh mechanism (simple interval or trigger on navigation/SPK status change). Choose the simplest approach — this is the first precedent in the navigation area.

</details>

<details>
<summary><b>FE-CR-12</b> — Audit Trail Adjustments</summary>

**Decision:** Add 24h time. Server-side sort for 4 columns, Old Value/New Value disabled.

**Task:**

1. Adjust `formatTimestamp` to include `hour: "2-digit", minute: "2-digit", hour12: false`.
2. Remove existing client-side sort. Change `handleSort` to add sort params to filter state → re-call API.
3. Replace `<TableSortHead>` → plain `<TableHead>` **only** for Old Value and New Value columns.
4. Ensure sort param names sent to the API are consistent with **BE-CR-14** validation.
</details>

<details>
<summary><b>FE-CR-13</b> — Fieldman ACL Permissions</summary>

**Decision:** Revoke access for 3 fields + dynamic ACL for DO Number.

**Task:**

1. Remove `order_date` + `has_travel_allowance` from fieldman_1's editable field list (Ongoing) in the Frontend field permission matrix.
2. Remove `order_date` from fieldman_2 (Ready).
3. DO Number for fieldman_2: build dynamic permission evaluation — check SPK's `delivery_order_number`, if empty → display as editable, if already filled → display as locked. Don't modify the static matrix, just add a condition in the layer that builds the editable field list.
4. Coordinate with **BE-CR-09/BE-CR-08**.
</details>

<details>
<summary><b>FE-CR-14</b> — SPK Section II & III UI</summary>

**Decision:** Completion Date removed (Section II). Red asterisk added (Section III).

**Task:**

1. **Section II**: remove the Completion Date input field along with its unlock/edit-toggle logic. Also remove from the Detail SPK page (read-only Section II view). Update form validation schema.
2. **Section III**: add an `isRequired` prop to the upload card label component. Pass `isRequired={true}` from the `MandatoryCard` component.
3. **Order**: work on this AFTER **FE-CR-17**/**BE-CR-12** replaces the Completion Date source column in the Done tab with automatic timestamp.
</details>

<details>
<summary><b>FE-CR-15</b> — Editable Code ID</summary>

**Decision:** New optional Code ID input in Add & Edit Customer/Supplier forms.

**Task:** Add a new input field (this is an addition, not un-disabling an existing field). Connect to the form validation schema as an optional field. Don't add format/range validation on FE — let **BE-CR-20** reject. Display Backend errors near the field (not a generic toast).

</details>

<details>
<summary><b>FE-CR-16</b> — Bulk Delete Master Data</summary>

**Context:** No selection/floating action bar pattern exists in this application — this is entirely new UI.

**Decision:** Checkbox + Select All on the active page. Absolutely disabled for User Management.

**Task:**

1. Add `isSelectable?: boolean` prop to the table component in `src/components/table.tsx`.
2. If `true`: render checkbox in the leftmost column + "Select All" in header → `selectedIds` state.
3. If `selectedIds.length > 0`: show floating action bar ("N items selected [Delete]").
4. Connect the Delete action to the **BE-CR-15** endpoint — add confirmation (follow the existing single-delete pattern).
5. Reset selection state after success / page change / filter change.
6. Specifically `users-list.view.tsx`: don't enable this prop.
</details>

<details>
<summary><b>FE-CR-17</b> — SPK List Table Layout</summary>

**Decision:** Column layout adjusted to match feedback exactly, columns outside the list are removed.

**Task:**

1. Restructure table headers across 3 SPK lists (Ongoing, Ready, Done): No. SPK, No. SJ, Customer, Plate No., Driver (data from **BE-CR-12**), SPK Date (with time, combined value from **BE-CR-12**), Updated Date (with time).
2. Ready + Done: add Completion Date column (with time). Ready tab source from `submitted_at` (**BE-CR-01**). Done tab source from `completed_at` (not the old `completion_date`).
3. Remove Order Type and Material Name columns.
4. Use the existing date+time display format — don't create a new format.
</details>

<details>
<summary><b>FE-CR-18</b> — Table Sorting (Global)</summary>

**Decision:** Master Data: all columns sortable. SPK Ongoing/Ready: all columns. SPK Done: only No. SPK, No. SJ, Date.

**Task:**

1. Use the existing sort header component in `src/components/table.tsx` (already used in Audit Trail).
2. In each Master Data/SPK list presenter: add `sortColumn`/`sortDirection` state, forward to API calls.
3. **Done tab SPK**: Customer, Plate No., Driver columns → plain non-interactive headers (no sort icon, not clickable).
4. Sort state is not persisted — resets to default on page refresh (use local state, not URL/localStorage).
</details>

<details>
<summary><b>FE-CR-19</b> — Reprint Action Buttons</summary>

**Context:** Ongoing: Reprint exists but Cashier has access. Ready: no Reprint at all. Done: no Reprint SPK. Fieldman 2: already correct without access.

**Decision:** F1 + Super Admin: Reprint SPK/UJ/Additional UJ in Ongoing/Ready. Done tab: only Reprint SPK for Super Admin. Cashier/Fieldman 2: no Reprint.

**Task:**

1. **Ongoing tab**: separate the Cashier menu branch from Super Admin. Remove Reprint from the Cashier menu. Remove the redeemed status restriction from Reprint UJ/Additional UJ buttons.
2. **Ready tab**: build new Reprint SPK/UJ/Additional UJ menu for Fieldman 1 + Super Admin (follow the Ongoing menu structure as reference).
3. **Done tab**: build new Reprint SPK for Super Admin only. Don't include Reprint UJ/Additional UJ.
4. Redeemed vouchers → connect to the archive endpoint **BE-CR-19** (not the regular reprint endpoint which rejects that status).
</details>

<details>
<summary><b>FE-CR-20</b> — Manual Voucher Redemption</summary>

**Context:** The Fieldman/Super Admin redemption history modal currently displays a truncated voucher `id` (sensitive Voucher Code material) with "VCH-" prefix — a security bug. The SPK number field (`voucher_number`) is already available in the same response data but unused. The Cashier history page is already correct.

**Decision:** Voucher No. (VCH-<SPK number>, safe) displayed consistently. Voucher Code (sensitive) never displayed on screen. Cashier gets a manual input fallback.

**Task:**

1. In the redemption history modal: replace the value source from `truncateUuid(row.voucherId)` to the SPK number field already in the response data. Don't touch the Cashier history page (already correct).
2. Add a "Voucher Code" input form + "Search/Redeem" button in the Cashier scanner area as fallback. Send to the existing redeem function → validation via **BE-CR-17**.
3. Distinguish labels: "Voucher No." (safe to display) vs "Voucher Code" (sensitive, don't display back after input).
4. Mark manual redeem results differently from QR in the history.
</details>

<details>
<summary><b>FE-CR-21</b> — Action Menu & Link</summary>

**Context:** Part A: the Action menu block in Ready is shared between Super Admin + Cashier — if "Edit SPK" is added there, Cashier gets it too. Part B: the No. SPK link in Ongoing only works for Fieldman 2 + Super Admin — Fieldman 1 and Cashier can't click it.

**Decision:** Edit SPK in Ready is Super Admin only. No. SPK link in Ongoing is opened for Fieldman 1 (but Cashier remains excluded).

**Task:**

1. **Part A**: add an "Edit SPK" option in the Ready tab Action menu — but needs more specific role branching than the current if/else (which only differentiates F1/F2 vs "other roles"). Ensure only Super Admin sees it.
2. **Part B**: loosen the allow-list from [F2, Super Admin] to [F1, F2, Super Admin]. Don't make it unconditional — Cashier doesn't have Detail SPK access.
</details>

<details>
<summary><b>FE-CR-22</b> — Done Tab Dropdown Filters</summary>

**Context:** Tokenized search in the Done tab is limited to work_orders columns for performance. Users still need a way to search by Customer/Plate No./Driver.

**Decision:** Separate FK dropdown filters — sends UUID directly, safe at any scale.

**Task:**

1. Modify `work-order-filter-bar.tsx` — add optional `showRelationFilter` props (Done tab only).
2. Render a "Filter By" dropdown (Customer/Plate No./Driver) + AutocompleteField that hits the existing Master Data autocomplete API.
3. When user selects an item, send `customer_id`/`vehicle_id`/`driver_id` as query params to the SPK list API (**BE-CR-04** already adds these params).
4. Ensure it can be combined with the tokenized search box + date range.
</details>

<details>
<summary><b>FE-CR-23</b> — Auto-Download Print SPK</summary>

**Context:** After SPK submission, only a success toast appears — no download. The existing "Print" flow (window.open HTML) must remain unchanged.

**Decision:** Submit → auto-download PDF SPK + Voucher → redirect to Ongoing. Manual Print flow continues alongside.

**Task:**

1. Call the new PDF endpoint (**BE-CR-21**) after successful SPK submission, for both documents.
2. Use the Blob download pattern from Master Data module (`createObjectURL` / `<a>`) — via the existing api client (not raw fetch) so auth tokens are included.
3. Navigate to Ongoing after both downloads start.
4. Filename: `SPK-<work_order_number>-<Date>` (not `display_number` which is still empty at this stage).
5. **Don't modify** the existing "Print" button and `window.open` logic.
</details>

---

## Database (DB) Tasks

| Card ID      | PM Card Title                   | Task Description                                                                                                                                                                                                                                                                                                                                 | Owner | Difficulty | Est  |
| :----------- | :------------------------------ | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---- | :--------- | :--- |
| **DB-CR-01** | **pg_trgm GIN Indexes**         | Create a Drizzle migration: `CREATE EXTENSION IF NOT EXISTS pg_trgm`. Create GIN indexes (`gin_trgm_ops`) on `work_orders.work_order_number`, `display_number`, `delivery_note_number`, `delivery_order_number`, `customers.name`, `vehicles.plate_number`, `drivers.name`. Follow the `add-drizzle-migration` skill. **Deploy with:** BE-CR-04. | BE1   | 🟢 Minor   | 0.3d |
| **DB-CR-02** | **Clean Up Data "Satuan"**      | Create a Drizzle migration to clean up `categories` rows with type "unit". Validate no active FKs reference these categories before execution. Consider soft delete vs hard delete. **Deploy AFTER:** BE-CR-02 is active.                                                                                                                        | BE1   | 🟢 Minor   | 0.3d |
| **DB-CR-03** | **Drop Completion Date Column** | Create a Drizzle migration to drop the `completion_date` column from the `work_order_volumes` table. Follow the existing direct drop pattern used in this project. **Deploy AFTER:** BE-CR-16 is active (code has stopped reading/writing this column).                                                                                          | BE1   | 🟢 Minor   | 0.2d |

**TOTAL DB: 3 Tasks — 0.8d (6.5 Hours)**

---

### Database Detail

<details>
<summary><b>DB-CR-01</b> — pg_trgm GIN Indexes</summary>

**Context:** `ILIKE '%...%'` queries on large tables (Done: 500K-1M rows) force Sequential Scans. GIN trigram indexes make ILIKE automatically use index scans.

**Task:** Create a new Drizzle migration file. Run `CREATE EXTENSION IF NOT EXISTS pg_trgm`. Create GIN indexes on 7 target columns: `work_orders` (4 columns: work_order_number, display_number, delivery_note_number, delivery_order_number) + `customers.name` + `vehicles.plate_number` + `drivers.name`. Operator class: `gin_trgm_ops`. Follow the `add-drizzle-migration` skill.

</details>

<details>
<summary><b>DB-CR-02</b> — Clean Up Data "Satuan"</summary>

**Context:** After the "unit" type is removed from the schema (**BE-CR-02**), old categories rows with this type become stale data that could crash Zod validation.

**Task:** Create a new Drizzle migration. Consider staying consistent with soft delete (set `is_active = false`) or hard delete (since it's stale data). If hard delete — validate no active FKs exist first. Deploy AFTER **BE-CR-02** code is active.

</details>

<details>
<summary><b>DB-CR-03</b> — Drop Completion Date Column</summary>

**Context:** The `completion_date` column in the `work_order_volumes` table is NOT NULL without a default. After code stops populating it (**BE-CR-16**), inserting/updating new rows could fail.

**Task:** Create a Drizzle migration that drops the column. Follow the existing direct drop pattern used in this project (not a deprecate-then-drop 2-phase approach). Deploy AFTER **BE-CR-16** code has stopped reading/writing this column.

</details>

---

## Overall Total

| Discipline       | Tasks | Workload                      |
| :--------------- | :---- | :---------------------------- |
| **Frontend**     | 23    | 14.9 Working Days (119 Hours) |
| **Backend + DB** | 24    | 16.2 Working Days (130 Hours) |

**Estimated Release: ~16.2 Working Days (~3-4 Calendar Weeks)**

> Timeline determined by the longest workload (BE + DB), not summed — since 1 FE and 1 BE work in parallel.
