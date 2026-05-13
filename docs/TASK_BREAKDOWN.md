# Task Breakdown

## Terral: Logistic Mine App

**Version:** 3.0.0
**Date:** 2026-05-13
**Author:** Tech Lead
**Status:** Active
**Methodology:** Scrum, four 1-week sprints (5 working days each)

---

## How to Use This Document

Each row is a sprint card. The **PM Card Title** column is the copyable line the PM pastes into the sprint board. The **Task Description** column is the developer view. Cards are pre-assigned at sprint planning; developers do not self-pick.

Columns:

- **Card ID**: stable identifier; used in branch names, commits, PRs. Format `<BE|FE|TL|DB>-S<sprint>-<NN>`.
- **PM Card Title**: copy this into the sprint board. One line, action-oriented.
- **Task Description**: what the developer builds.
- **AC**: acceptance criteria ids this card satisfies.
- **Owner**: assigned at sprint planning.
- **Est**: developer-days.
- **Docs**: the authoritative document sections for this card.

State (Backlog, In Progress, In Review, Done) is tracked on the sprint board, not in this file.

## Team and Sprint Capacity

| Role       | Name placeholder |
| ---------- | ---------------- |
| Tech Lead  | TL               |
| Backend    | BE1              |
| Frontend   | FE1, FE2         |

| Sprint length | Working days per sprint | Effective days (minus ceremonies) |
| ------------- | ----------------------- | --------------------------------- |
| 5 days        | 5                       | BE1: ~4, each FE: ~4              |

A sprint is one working week. Sprint planning happens on Monday, code freeze for the Test environment happens Thursday, Sprint Review and Retro happen Friday. Scope that does not fit rolls to the next sprint.

## Work Model: Pre-Assigned + API Scaffold

Sprint 0 is Tech Lead only. It ships every DB table, every API endpoint as a scaffold with a hardcoded response that matches `docs/api-specs/`, and every frontend page as a placeholder with a title and links to the other pages relevant to each role.

From Sprint 1 onward:

- Backend swaps scaffolds for real logic card by card, keeping the HTTP contract stable.
- Frontend implements real views and wires them to the API directly.
- No one is blocked by anyone.

---

## Sprint 0: Scaffolding (Tech Lead)

Runs in the week before Sprint 1.

| Card ID | PM Card Title                                                        | Task Description                                                                                                      | AC  | Owner | Est  | Docs                                                      |
| ------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --- | ----- | ---- | --------------------------------------------------------- |
| TL-01   | Bootstrap Bun monorepo and workspace config                           | Root `package.json` with `workspaces: ["packages/*"]`, `tsconfig.json`, path alias `@terral/shared`.                  | -   | TL    | 0.5d | technical-specs/03-repository-structure.md §3.1, §3.2     |
| TL-02   | Scaffold Next.js 15 App Router app + OpenAPI docs                     | App skeleton with Tailwind, `(auth)` and `(app)` layouts. Mount Scalar UI at `app/api/v1/docs/route.ts` via `@scalar/nextjs-api-reference`. Serve the spec at `app/api/v1/docs/openapi.json/route.ts`. Initialize `src/lib/openapi.ts` registry using `@asteasolutions/zod-to-openapi`. | - | TL | 1d | technical-specs/03-repository-structure.md, 04-tech-stack.md, 05-module-definitions.md §5.3 |
| TL-03   | Set up `packages/shared`                                              | Flat files: `role.ts`, `work-order-status.ts`, `order-type.ts`, `vehicle-type.ts`, `voucher.ts`, `attachment-category.ts`, `location-type.ts`, `constants.ts`, `index.ts`. One Zod enum per file + inferred type. No request or response schemas in shared. | - | TL | 0.5d | technical-specs/03-repository-structure.md §3.4, 05-module-definitions.md §5.1 |
| TL-04   | Author Docker Compose files for all envs                              | `docker-compose.yml` (dev: Postgres + Redis), `docker-compose.app.prod.yml`, `docker-compose.db.prod.yml`.             | -   | TL    | 1d   | DEPLOYMENT_PLAN.md §2, §4.2, §4.3                         |
| TL-05   | Author CI workflow                                                    | `.github/workflows/ci.yml` runs lint, fmt, type-check, test, build on every PR and on every push to `dev`/`test`/`main`. | -   | TL    | 0.5d | CODE_REVIEW_CHECKLIST.md                                  |
| TL-06   | Author deploy workflow with manual triggers only                      | `.github/workflows/deploy.yml`: `workflow_dispatch` with env selector; release tag triggers prod build. Push triggers removed. | - | TL    | 0.5d | DEPLOYMENT_PLAN.md §3                                     |
| TL-07   | Author Nginx site configs                                              | `deploy/nginx-app.conf` (TLS termination, proxy) and `deploy/nginx-db.conf` (stream proxy, source-IP allowlist).       | -   | TL    | 0.5d | DEPLOYMENT_PLAN.md §4.4, §4.5                             |
| TL-08   | Write dev-setup and reset scripts                                     | `scripts/setup-dev.sh`, `scripts/generate-jwt-keys.ts`, `scripts/reset-db.sh`, `scripts/import-master-data.ts` (skeleton). | - | TL    | 1d   | ONBOARDING_GUIDE.md §3                                    |
| TL-09   | Wire Drizzle client and migration runner                              | `src/db/client.ts`, `src/db/migrate.ts`, `src/db/seed-prod.ts`, `src/db/seed-dev.ts`, `src/db/seed-qa.ts`.              | -   | TL    | 0.5d | technical-specs/06-data-model.md, CODING_STANDARD.md §5   |
| TL-10   | Add global middleware and HTTP helpers                                | `src/middleware.ts` (CSP, security headers, request id), `src/lib/http.ts`.                                           | -   | TL    | 0.5d | technical-specs/07-security.md §7.7                       |
| TL-11   | Validate env via Zod                                                  | `src/lib/config.ts` with the full variable set.                                                                       | -   | TL    | 0.5d | technical-specs/11-environment-configuration.md           |
| TL-12   | Ship shared lib helpers                                                | `src/lib/errors.ts`, `src/lib/api-client.ts`, `src/lib/local-draft.ts` (`"Simpan"` helper), `src/lib/qr.ts`, `src/lib/work-order-number.ts`, `src/lib/s3.ts`, `src/lib/jwt.ts`. | - | TL | 1d   | CODING_STANDARD.md §11, technical-specs/09-authentication.md, technical-specs/10-integration-points.md |
| TL-13   | Ship auth and RBAC middleware                                         | `src/middleware/auth.ts`, `src/middleware/rbac.ts`, `withRbac` helper.                                                | -   | TL    | 1d   | technical-specs/09-authentication.md §9.4                 |
| TL-14   | Build app shell (topbar, sidebar, layouts)                            | `(auth)/login/layout.tsx`, `(app)/layout.tsx` with topbar, sidebar, avatar menu; no business logic.                   | -   | TL    | 1.5d | business/textual-design-fieldman-1.md (layout), 03-repository-structure.md |
| TL-15   | Apply Tailwind theme tokens                                           | Tokens that match the textual-design color system (red brand, gray surfaces).                                         | -   | TL    | 0.5d | business/textual-design-*.md                              |
| TL-16   | Create every DB table and the first migration                         | All tables from the data model: `users`, `customers`, `materials`, `locations`, `vehicles`, `drivers`, `travel_allowance_rates`, `work_orders`, `work_order_volumes`, `work_order_attachments`, `vouchers`, `voucher_redemptions`, `audit_logs`, `work_order_daily_counters`. One initial migration committed. | - | TL | 2d | technical-specs/06-data-model.md |
| TL-17   | Scaffold every API endpoint with a shape-valid response               | One PR per service folder (`auth`, `work-orders`, `audit`, `storage`, `documents`, `master-data`, `health`). For each endpoint: create `src/modules/<service>/<endpoint>/` with `handler.ts`, `service.ts`, `schema.ts` (request + response + OpenAPI operation), and `test.ts`. Register the operation in `src/lib/openapi.ts`. Wrap the handler with `withRbac` in `<service>.route.ts`. Re-export the verb from `src/app/api/v1/<path>/route.ts`. Each endpoint returns a hardcoded JSON envelope that matches `docs/api-specs/`. Contract tests pass. | - | TL | 3d | api-specs/_index.md and every per-service file, 05-module-definitions.md §5.1 |
| TL-18   | Scaffold every frontend page as a placeholder with cross-links         | One `page.tsx` per route in `src/app/(auth)/...`, `src/app/(app)/...`, `src/app/print/...`. Each shows its page name centered and lists links to the other pages that the current role is allowed to see. No forms, no API calls, no state. | - | TL | 1.5d | business/textual-design-*.md (route list), technical-specs/03-repository-structure.md §3.1 |
| TL-19   | Ship agent skill files                                                 | Content under `.claude/skills/<name>/SKILL.md`. Verify each opens cleanly.                                             | -   | TL    | 0.5d | .claude/skills/                                           |

Sprint 0 total: ~17.5 developer-days, absorbed by the Tech Lead across a one-week ramp before Sprint 1. At the end of Sprint 0 every endpoint answers with valid JSON, every page renders with its name and links, and every DB table exists.

---

## Sprint 1: `"Create SPK"` + Login

Stories: US-01, US-02, US-03, US-04, US-13, US-15, US-16.

Goal: Fieldman 1 logs in, creates an SPK, prints the SPK and `"Voucher Uang Jalan"`, and sees it on the Ongoing list. All roles can log in.

### Backend

| Card ID   | PM Card Title                                                       | Task Description                                                                                                                   | AC                                                       | Owner | Est  | Docs                                                                                         |
| --------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----- | ---- | -------------------------------------------------------------------------------------------- |
| BE-S1-01  | Implement real `POST /auth/login`                                    | bcrypt verify, JWT issue, refresh-token cookie. Success returns the token pair; any auth failure returns the AC-15.03 message verbatim. | AC-15.01, AC-15.03                                       | BE1   | 0.6d | api-specs/02-authentication.md, technical-specs/09-authentication.md                         |
| BE-S1-02  | Implement real `POST /auth/logout`                                   | Blacklist refresh `jti` in Redis, clear cookie.                                                                                     | AC-16.01                                                 | BE1   | 0.3d | api-specs/02-authentication.md                                                               |
| BE-S1-03  | Implement real `POST /auth/refresh`                                  | jose verify and Redis blacklist check.                                                                                              | AC-15.01                                                 | BE1   | 0.3d | api-specs/02-authentication.md                                                               |
| BE-S1-04  | Implement master-data autocomplete queries                           | `GET /master-data/customers`, `/materials`, `/locations`, `/vehicles`, `/drivers`. Case-insensitive `q`, active-only filter.        | AC-02.03-AC-02.10                                        | BE1   | 0.8d | api-specs/07-master-data.md                                                                  |
| BE-S1-05  | Implement `GET /master-data/travel-allowance-rates/lookup`            | Lookup by `(origin_location_id, destination_location_id)`.                                                                          | AC-03.01, AC-03.03                                       | BE1   | 0.3d | api-specs/07-master-data.md                                                                  |
| BE-S1-06  | Implement work-order-number generator                                 | Redis `INCR work-order:counter:YYMMDD`; Postgres fallback `work_order_daily_counters`.                                              | AC-01.12                                                 | BE1   | 0.4d | technical-specs/05-module-definitions.md §5.10.1                                             |
| BE-S1-07  | Implement QR HMAC helper                                              | `src/lib/qr.ts`: HMAC-SHA256 sign and verify.                                                                                       | AC-04.02                                                 | BE1   | 0.3d | technical-specs/05-module-definitions.md §5.5                                                |
| BE-S1-08  | Implement real `POST /work-orders`                                   | Uniqueness checks, travel-allowance lookup, counter, primary voucher issuance, audit write, single transaction.                      | AC-01.01-AC-01.11, AC-01.17-AC-01.21, AC-03.01, AC-03.04 | BE1   | 1.0d | api-specs/03-work-orders.md `POST /work-orders`, technical-specs/06-data-model.md            |
| BE-S1-09  | Implement real `GET /work-orders` list                               | Status + filter support; pagination.                                                                                                | AC-01.11, AC-01.15, AC-01.16, AC-13.01-AC-13.04          | BE1   | 0.5d | api-specs/03-work-orders.md `GET /work-orders`                                               |
| BE-S1-10  | Implement real `GET /work-orders/:id`                                | Full detail with joined lookups.                                                                                                     | AC-01.11, AC-11.01                                       | BE1   | 0.3d | api-specs/03-work-orders.md `GET /work-orders/:id`                                            |
| BE-S1-11  | Generate SPK print HTML                                              | `GET /documents/work-orders/:id`: two-copy layout (`@media print`).                                                                  | AC-04.01, AC-04.04                                       | BE1   | 0.5d | api-specs/04-documents.md, business/textual-design-fieldman-1.md                             |
| BE-S1-12  | Generate primary voucher print HTML                                  | `GET /documents/vouchers/:id`: voucher layout with SVG QR.                                                                           | AC-04.02, AC-04.03                                       | BE1   | 0.5d | api-specs/04-documents.md                                                                    |
| BE-S1-13  | Implement QR redeem callback                                          | `POST /documents/vouchers/:id/redeem`: validate HMAC, transition voucher to `redeemed`, insert `voucher_redemptions`, render Bahasa Indonesia confirmation page. | Cross-cutting voucher state                  | BE1   | 0.4d | api-specs/04-documents.md, technical-specs/05-module-definitions.md §5.5                      |
| BE-S1-14  | Wire all health probes                                                | `/health`, `/health/db`, `/health/redis`, `/health/s3`, `/health/services`.                                                          | Phase 1 must-have                                        | BE1   | 0.4d | api-specs/08-system.md                                                                        |

Backend Sprint 1 load: ~6.6d against ~4d capacity. Cards BE-S1-11 and BE-S1-13 roll to Sprint 2 if capacity is hit; the scaffolds keep returning valid JSON so the frontend is not blocked.

### Frontend

| Card ID   | PM Card Title                                                       | Task Description                                                                                                                   | AC                                                    | Owner | Est  | Docs                                                                                                  |
| --------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----- | ---- | ----------------------------------------------------------------------------------------------------- |
| FE-S1-01  | Polish app shell (topbar avatar + Logout, sidebar active states)     | Replace the Sprint 0 placeholder shell with the real topbar, sidebar states, and the avatar menu with `"Logout"`.                   | US-15, US-16                                          | FE1   | 0.8d | business/textual-design-fieldman-1.md (Topbar, Sidebar)                                                |
| FE-S1-02  | Build login page                                                    | Username + password form, inline errors, submit button. Error copy `"Username atau Password Anda Salah"` (AC-15.03). On successful login redirect to `/work-orders/ongoing` (AC-15.01) and show toast `"Login Berhasil"` (AC-15.02). `"Forgot Password?"` visual link present but non-functional in Phase 1. | AC-15.01, AC-15.02, AC-15.03                          | FE1   | 0.8d | business/textual-design-fieldman-1.md (Login Page), api-specs/02-authentication.md                     |
| FE-S1-03  | Wire auth context and token refresh                                  | In-memory access token, silent refresh, clear `terral:draft:*` on logout via `clearAllDraftsFor(user.id)`.                          | AC-15.01, AC-16.01                                    | FE1   | 0.8d | CODING_STANDARD.md §11, technical-specs/09-authentication.md                                          |
| FE-S1-04  | Add auth and role route guards                                      | Redirect unauthenticated users to `/login`; block role-scoped pages.                                                                | AC-15.01                                              | FE1   | 0.4d | technical-specs/09-authentication.md §9.4                                                             |
| FE-S1-05  | Build Work Order list shell                                         | Sidebar sub-items (`"Ongoing"`, `"Ready To Process"`, `"Done"`), filter bar, pagination.                                             | AC-13.01-AC-13.04                                     | FE1   | 0.8d | business/textual-design-fieldman-1.md (Work Order Management list)                                    |
| FE-S1-06  | Build Ongoing list for Fieldman 1                                   | Table with columns per AC-13.04, `···` action menu with `"Edit SPK"`, `"Reprint SPK"`, `"Reprint Voucher UJ"`. Menu items link to the Sprint-0 placeholder pages until the real Edit SPK lands in Sprint 3 (FE-S3-08). | AC-01.11, AC-01.15, AC-01.16, AC-13.05, AC-03.06      | FE1   | 1.0d | business/textual-design-fieldman-1.md (Ongoing list)                                                  |
| FE-S1-07  | Wire Reprint SPK and Reprint Voucher actions                        | Each opens the print page and triggers `window.print()`.                                                                             | AC-03.06                                              | FE1   | 0.4d | business/textual-design-fieldman-1.md (Voucher print view)                                             |
| FE-S1-08  | Build Create SPK form                                               | Two-column layout matching the textual design, field order and labels in Bahasa Indonesia.                                            | AC-01.01, AC-01.02                                    | FE2   | 1.0d | business/textual-design-fieldman-1.md (Create SPK Page)                                                |
| FE-S1-09  | Build autocomplete component                                        | Debounced input bound to master-data GETs; case-insensitive; empty-state `"Data tidak ditemukan"`.                                   | AC-02.03-AC-02.10                                     | FE2   | 1.0d | api-specs/07-master-data.md                                                                           |
| FE-S1-10  | Drive mandatory-field rules off `"Jenis Order"`                     | Material and `"Nomor DO"` become mandatory when `order_type = trucking_material`; optional otherwise.                                | AC-01.17, AC-01.18                                    | FE2   | 0.3d | api-specs/03-work-orders.md `POST /work-orders`                                                        |
| FE-S1-11  | Wire `"Uang Jalan Dimuka"` checkbox and auto-fill                   | On tick, call the lookup endpoint; auto-fill the amount; field is read-only; updates when `"Lokasi"` changes.                       | AC-03.01-AC-03.04                                     | FE2   | 0.5d | api-specs/07-master-data.md `GET /master-data/travel-allowance-rates/lookup`                           |
| FE-S1-12  | Wire `"Simpan"` (draft) and `"Kirim"` (submit) for `"Create SPK"`   | `"Simpan"` calls `saveDraft(...)`; toast `"SPK berhasil disimpan. Lanjut Kirim SPK"`. `"Kirim"` calls `POST /work-orders`; toast `"SPK berhasil dikirim"`; clears draft; activates `"Cetak"` and reveals `"Kembali"`. | AC-01.03-AC-01.11, AC-01.14, AC-01.08, AC-01.09             | FE2   | 1.0d | CODING_STANDARD.md §11, api-specs/03-work-orders.md `POST /work-orders`                                |
| FE-S1-13  | Show uniqueness error banners                                       | Map `DUPLICATE_DELIVERY_NOTE_NUMBER`, `DUPLICATE_DELIVERY_ORDER_NUMBER`, and combined to the AC-specified Bahasa Indonesia messages. | AC-01.19, AC-01.20, AC-01.21                          | FE2   | 0.4d | api-specs/03-work-orders.md Errors section                                                             |
| FE-S1-14  | Build print pages                                                    | `src/app/print/work-orders/[id]/page.tsx` and `src/app/print/vouchers/[id]/page.tsx`. Trigger `window.print()` on load.             | AC-04.01-AC-04.04                                     | FE2   | 0.8d | business/textual-design-fieldman-1.md (Voucher print view)                                             |

Frontend Sprint 1 load: ~10.0d against ~8d capacity. FE-S1-14 prints can slip to Sprint 2; the list and create flow are the sprint commitment.

---

## Sprint 2: Fieldman 2 Flow and Audit

Stories: US-06, US-07, US-08, US-09, US-14.

Goal: Fieldman 2 moves work orders Ongoing to Ready to Process, completes the three-section `"Proses SPK"` flow, and submits to Done. Super Admin queries the Audit Trail and exports to Excel.

### Backend

| Card ID   | PM Card Title                                             | Task Description                                                                                                                | AC                                               | Owner | Est  | Docs                                                                                            |
| --------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----- | ---- | ----------------------------------------------------------------------------------------------- |
| BE-S2-01  | Implement `POST /work-orders/:id/submit` (`"Selesai"`)    | Transition `ongoing -> ready_to_process`; audit write.                                                                           | AC-06.01, AC-06.04                               | BE1   | 0.4d | api-specs/03-work-orders.md                                                                     |
| BE-S2-02  | Free driver and vehicle in autocomplete                   | Filter availability by `work_orders.status`.                                                                                     | AC-06.02, AC-06.03                               | BE1   | 0.4d | api-specs/07-master-data.md, technical-specs/05-module-definitions.md                           |
| BE-S2-03  | Implement real `PATCH /work-orders/:id`                  | Field-level role-and-status matrix; uniqueness re-check on `delivery_*_number`; travel-allowance relookup on location change.    | AC-07.04-AC-07.09, AC-10.01-AC-10.15             | BE1   | 1.2d | api-specs/03-work-orders.md `PATCH /work-orders/:id`, technical-specs/06-data-model.md §6.5      |
| BE-S2-04  | Implement volume conversion                               | Ton to m3 using density, volume differences.                                                                                     | AC-08.02-AC-08.05                                | BE1   | 0.4d | technical-specs/05-module-definitions.md §5.10.4                                                 |
| BE-S2-05  | Implement `PATCH /work-orders/:id/process`                | Transition `ready_to_process -> done`; compute derived volumes; assign `display_number`; validate mandatory attachments present.  | AC-08.06, AC-09.03-AC-09.09                      | BE1   | 0.8d | api-specs/03-work-orders.md `PATCH /work-orders/:id/process`                                    |
| BE-S2-06  | Implement real attachment upload + list + delete          | Multipart upload, S3 put, presigned list, soft-delete for `others` only.                                                          | AC-09.01, AC-09.02                               | BE1   | 0.8d | api-specs/03-work-orders.md attachments, api-specs/06-storage.md                                |
| BE-S2-07  | Implement real `GET /audit`                              | Filters by module, action, record id, date range, user id; paginated.                                                             | AC-14.01-AC-14.03                                | BE1   | 0.7d | api-specs/05-audit.md `GET /audit`                                                              |
| BE-S2-08  | Implement XLSX export                                     | `POST /audit/export`: render XLSX, upload to S3, return presigned URL; audit the export itself.                                   | AC-14.04                                         | BE1   | 0.8d | api-specs/05-audit.md `POST /audit/export`                                                      |
| BE-S2-09  | Ship S3 helper                                            | `lib/s3.ts` covering put, delete, presigned GET.                                                                                  | Cross-cutting                                    | BE1   | 0.4d | technical-specs/10-integration-points.md §10.1                                                  |

Backend Sprint 2 load: ~5.9d against ~4d capacity. BE-S2-08 XLSX export can slip to Sprint 3 if the attachments and edit flow consume capacity.

### Frontend

| Card ID   | PM Card Title                                                     | Task Description                                                                                                                | AC                                     | Owner | Est  | Docs                                                                                                 |
| --------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ----- | ---- | ---------------------------------------------------------------------------------------------------- |
| FE-S2-01  | Build Ongoing list for Fieldman 2                                  | Row click opens `"View SPK"`; action menu shows `"Selesai"`.                                                                     | AC-13.06                               | FE1   | 0.4d | business/textual-design-fieldman-2.md (Ongoing list)                                                 |
| FE-S2-02  | Build `"View SPK"` page (Ongoing variant)                         | Three-accordion layout; only Section I expanded; `"Kembali"` button.                                                              | AC-11.01                               | FE1   | 0.8d | business/textual-design-fieldman-2.md (View SPK Ongoing)                                             |
| FE-S2-03  | Build Ready To Process list for Fieldman 2                        | Action link `"Proses SPK"` per row.                                                                                              | AC-13.09                               | FE1   | 0.3d | business/textual-design-fieldman-2.md (Ready list)                                                   |
| FE-S2-04  | Build `"Proses SPK"` Section I                                    | Data grid, `"Edit SPK"` button, `"Section I Checked"` button to unlock Section II.                                                | AC-07.01, AC-07.02, AC-07.10           | FE1   | 0.8d | business/textual-design-fieldman-2.md (Proses SPK)                                                   |
| FE-S2-05  | Build `"Edit SPK"` from `"Proses SPK"` Section I                  | Pencil-per-field unlock, check icon confirm, role-matrix enforcement, Simpan draft, Kirim `PATCH /work-orders/:id`.               | AC-07.03-AC-07.09                      | FE1   | 1.2d | business/textual-design-fieldman-2.md, technical-specs/06-data-model.md §6.5                         |
| FE-S2-06  | Build `"Proses SPK"` Section II                                   | Volume form with ton to m3 auto-conversion, per-section `"Save"` button.                                                          | AC-08.01-AC-08.06                      | FE2   | 1.0d | business/textual-design-fieldman-2.md (Section II)                                                   |
| FE-S2-07  | Build `"Proses SPK"` Section III                                  | Four mandatory upload cards + `"Lain-Lain"` multi-file; replace flow; drive footer `"Simpan"` enablement.                         | AC-09.01, AC-09.02                     | FE2   | 1.0d | business/textual-design-fieldman-2.md (Section III)                                                  |
| FE-S2-08  | Wire `"Proses SPK"` footer `"Simpan"` and `"Kirim"`                 | `"Simpan"` saves Section II draft; `"Kirim"` calls `PATCH /work-orders/:id/process`; clears draft.                                 | AC-09.03-AC-09.08                      | FE2   | 0.6d | CODING_STANDARD.md §11, api-specs/03-work-orders.md                                                   |
| FE-S2-09  | Build Done list                                                    | New columns `"Tanggal Selesai"` + `"Nama Material"` inserted; `display_number` prefix rendering.                                  | AC-09.09, AC-13.04                     | FE2   | 0.5d | business/textual-design-fieldman-1.md (Done list)                                                    |
| FE-S2-10  | Build Audit Trail page                                             | Filter bar (module, action, record id, date range); sortable table.                                                                | AC-14.01-AC-14.03                      | FE1   | 1.2d | business/textual-design-superadmin.md (Audit Trail)                                                  |
| FE-S2-11  | Wire Audit Export download                                         | `"Export Excel"` button that triggers download from presigned URL.                                                                | AC-14.04                               | FE1   | 0.4d | api-specs/05-audit.md                                                                                |
| FE-S2-12  | Build action columns for Fieldman 1 Ready and Done lists           | Action column shows `"Detail SPK"` only (no `···` menu) on both lists; links to the `"Detail SPK"` placeholder until FE-S3-05 lands. | AC-13.08, AC-13.11                     | FE1   | 0.3d | business/textual-design-fieldman-1.md (Ready and Done lists)                                          |
| FE-S2-13  | Build Ready To Process list for Super Admin                        | Action column `···` menu with `"Detail SPK"` and `"Reprint SPK"`.                                                                  | AC-13.10                               | FE1   | 0.3d | business/textual-design-superadmin.md (Ready list)                                                   |

Frontend Sprint 2 load: ~8.8d against ~8d capacity. Tight; FE-S2-12 and FE-S2-13 may roll to Sprint 3 since they only require the Sprint-0 list shell to be in place.

---

## Sprint 3: `"Uang Jalan Tambahan"`, `"Edit SPK"`, `"Detail SPK"`

Stories: US-05, US-10, US-11, US-12.

Goal: Super Admin adds `"Uang Jalan Tambahan"` on redeemed work orders. `"Detail SPK"` and `"Riwayat Pencairan"` are complete. `"Edit SPK"` covers every role-and-status combination.

### Backend

| Card ID   | PM Card Title                                               | Task Description                                                                                                               | AC                                       | Owner | Est  | Docs                                                          |
| --------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- | ----- | ---- | ------------------------------------------------------------- |
| BE-S3-01  | Implement `POST /work-orders/:id/additional-travel-allowance` | Issue an `additional` voucher with an independent QR; update totals; audit.                                                    | AC-05.01-AC-05.07                        | BE1   | 0.8d | api-specs/03-work-orders.md, api-specs/04-documents.md        |
| BE-S3-02  | Implement voucher reprint                                    | `POST /documents/vouchers/:id/reprint`: invalidate old token, issue new, increment `reprint_count`, audit.                     | Cross-cutting voucher state              | BE1   | 0.5d | api-specs/04-documents.md                                     |
| BE-S3-03  | Generate additional voucher print HTML                       | `GET /documents/additional-vouchers/:id`.                                                                                       | AC-12.01, AC-12.02, AC-12.04             | BE1   | 0.4d | api-specs/04-documents.md                                     |
| BE-S3-04  | Query voucher redemption history                             | Endpoint or expand `GET /work-orders/:id` to return the `voucher_redemptions` view for `"Riwayat Pencairan"`.                   | AC-11.06, AC-12.03, AC-12.05             | BE1   | 0.5d | api-specs/03-work-orders.md `GET /work-orders/:id`             |
| BE-S3-05  | Enrich `GET /work-orders/:id`                                | Voucher statuses, totals, redemption history so `"Detail SPK"` has one call.                                                     | AC-11.04, AC-11.05, AC-11.06             | BE1   | 0.5d | api-specs/03-work-orders.md                                    |
| BE-S3-06  | Extend edit rules for Super Admin on Done                    | Permit Section I changes on `done`; preserve audit log for every field.                                                          | AC-10.03-AC-10.08                        | BE1   | 0.8d | technical-specs/06-data-model.md §6.5                          |

Backend Sprint 3 load: ~3.5d against ~4d capacity.

### Frontend

| Card ID   | PM Card Title                                                   | Task Description                                                                                                                | AC                                      | Owner | Est  | Docs                                                                |
| --------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----- | ---- | ------------------------------------------------------------------- |
| FE-S3-01  | Build Super Admin action menu on Ongoing                         | Items: `"Detail SPK"`, `"Edit SPK"`, `"Penambah UJ"` (only when primary voucher = `redeemed`, AC-05.01), `"Reprint SPK"`, `"Reprint Voucher UJ"` (hidden when voucher = `redeemed`, AC-13.05), `"Print Voucher UJ Tambahan"` (only when an additional voucher exists, AC-05.06). | AC-05.01, AC-05.06, AC-13.05, AC-13.07 | FE1   | 0.6d | business/textual-design-superadmin.md (Ongoing action menu)         |
| FE-S3-02  | Build `"Penambahan Uang Jalan"` page                             | Pre-filled read-only form; editable `"Uang Jalan Tambahan"` field; Simpan draft + Kirim.                                         | AC-05.02, AC-05.03                      | FE1   | 0.8d | business/textual-design-superadmin.md                                |
| FE-S3-03  | Wire UJ Tambahan submit and redirect                              | Toast `"Uang Jalan Tambahan berhasil dikirim"`; redirect to Ongoing list.                                                        | AC-05.04, AC-05.05                      | FE1   | 0.3d | business/textual-design-superadmin.md                                |
| FE-S3-04  | Build `"Print Voucher UJ Tambahan"` page                         | Layout identical to primary voucher with different amount and QR.                                                                 | AC-12.01, AC-12.02, AC-12.04            | FE1   | 0.5d | business/textual-design-superadmin.md                                |
| FE-S3-05  | Build `"Detail SPK"` for Ongoing, Ready, Done                     | Accordion expansion rules per status; `"Voucher Redeemed"` badge shown only on Ready and Done (suppressed on Ongoing per textual-design-superadmin.md:28); `"Redeem History"` button. | AC-11.01-AC-11.03                       | FE2   | 1.2d | business/textual-design-fieldman-1.md, textual-design-superadmin.md  |
| FE-S3-06  | Render voucher status pills                                       | `"Terbayar"` when `status = redeemed`; `"Belum Terbayar"` otherwise. Applies to both vouchers.                                   | AC-11.04, AC-11.05                      | FE2   | 0.3d | GLOSSARY.md §6                                                        |
| FE-S3-07  | Build `"Riwayat Pencairan"` modal                                | Totals card + table of redemptions.                                                                                               | AC-11.06, AC-12.03, AC-12.05            | FE2   | 0.8d | api-specs/03-work-orders.md                                          |
| FE-S3-08  | Build Edit SPK for Fieldman 1 and Super Admin on Ongoing          | Pencil-per-field unlock, role matrix, Simpan draft, Kirim.                                                                        | AC-10.01-AC-10.03, AC-10.06-AC-10.15    | FE1   | 1.2d | business/textual-design-fieldman-1.md, technical-specs/06-data-model.md §6.5 |
| FE-S3-09  | Build Edit SPK for Super Admin on Done                            | Accordion view with partial Section II and Section III edits.                                                                     | AC-10.04, AC-10.05, AC-10.07            | FE2   | 1.0d | business/textual-design-superadmin.md                                 |
| FE-S3-10  | Build Edit SPK for Fieldman 2 on Done                             | Section II and Section III only with pencil-per-row.                                                                              | AC-10.07                                | FE2   | 0.6d | business/textual-design-fieldman-2.md                                 |
| FE-S3-11  | Wire reprint flow end-to-end                                       | `"Reprint Voucher UJ"` disappears when voucher is `"Terbayar"`; reprint action produces a new QR.                                 | Cross-cutting voucher state             | FE1   | 0.4d | api-specs/04-documents.md                                             |

Frontend Sprint 3 load: ~7.7d against ~8d capacity.

---

## Sprint 4: Master Data

Stories: US-17, US-18, US-19, US-20, US-21, US-22, US-23.

Goal: Super Admin manages every master-data entity end-to-end.

### Backend

| Card ID   | PM Card Title                                        | Task Description                                                                                          | AC    | Owner | Est  | Docs                                                          |
| --------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----- | ----- | ---- | ------------------------------------------------------------- |
| BE-S4-01  | Implement Users CRUD                                  | Create, list, edit, soft-delete; `Bun.password.hash` on create and on password change.                     | US-17 | BE1   | 0.8d | api-specs/07-master-data.md Users                             |
| BE-S4-02  | Implement Customers CRUD                              | Standard CRUD; `code` unique.                                                                              | US-18 | BE1   | 0.4d | api-specs/07-master-data.md Customers                         |
| BE-S4-03  | Implement Materials CRUD                              | Standard CRUD; `code` unique.                                                                              | US-19 | BE1   | 0.4d | api-specs/07-master-data.md Materials                         |
| BE-S4-04  | Implement Locations CRUD                              | Standard CRUD; enforce `type` enum.                                                                        | US-20 | BE1   | 0.4d | api-specs/07-master-data.md Locations                         |
| BE-S4-05  | Implement Travel Allowance Rates CRUD                 | Standard CRUD; pair uniqueness where `is_active = true`.                                                   | US-21 | BE1   | 0.5d | api-specs/07-master-data.md Travel Allowance Rates            |
| BE-S4-06  | Implement Vehicles CRUD                               | Standard CRUD; `plate_number` unique.                                                                      | US-22 | BE1   | 0.4d | api-specs/07-master-data.md Vehicles                          |
| BE-S4-07  | Implement Drivers CRUD                                | Standard CRUD.                                                                                             | US-23 | BE1   | 0.4d | api-specs/07-master-data.md Drivers                           |
| BE-S4-08  | Implement Excel master-data import                    | `scripts/import-master-data.ts`: Excel read, Zod validate, upsert by natural key, audit per row.           | US-17 to US-23 | BE1 | 1.0d | technical-specs/10-integration-points.md §10.6                  |

Backend Sprint 4 load: ~4.3d against ~4d capacity.

### Frontend

| Card ID   | PM Card Title                                      | Task Description                                                                                    | Owner | Est  | Docs                                                          |
| --------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----- | ---- | ------------------------------------------------------------- |
| FE-S4-01  | Add Master Data sidebar section                     | Visible to Super Admin only.                                                                        | FE1   | 0.2d | business/textual-design-superadmin.md                         |
| FE-S4-02  | Build Users management page                         | List + create + edit + soft-delete; role picker; password field.                                    | FE1   | 1.2d | api-specs/07-master-data.md Users                             |
| FE-S4-03  | Build Customers management page                     | List + create + edit + soft-delete.                                                                 | FE1   | 0.8d | api-specs/07-master-data.md Customers                         |
| FE-S4-04  | Build Materials management page                     | List + create + edit + soft-delete.                                                                 | FE1   | 0.8d | api-specs/07-master-data.md Materials                         |
| FE-S4-05  | Build Locations management page                     | List + create + edit + soft-delete with `type` picker.                                              | FE2   | 0.8d | api-specs/07-master-data.md Locations                         |
| FE-S4-06  | Build Travel Allowance Rates management page        | List + create + edit; pair picker + amount.                                                          | FE2   | 1.0d | api-specs/07-master-data.md Travel Allowance Rates            |
| FE-S4-07  | Build Vehicles management page                       | List + create + edit + soft-delete.                                                                 | FE2   | 0.8d | api-specs/07-master-data.md Vehicles                          |
| FE-S4-08  | Build Drivers management page                        | List + create + edit + soft-delete.                                                                 | FE2   | 0.8d | api-specs/07-master-data.md Drivers                           |
| FE-S4-09  | Extract shared master-data table + form pattern     | After the second page, refactor into a shared component to keep files under 300 lines.              | FE1 or FE2 | 0.8d | CODING_STANDARD.md §4                                    |

Frontend Sprint 4 load: ~7.2d against ~8d capacity.

---

## Definition of Done (per card)

Applies to every BE and FE card:

- Code follows [`CODING_STANDARD.md`](CODING_STANDARD.md).
- `bun run type-check`, `bun test`, `bun run lint`, `bun run fmt`, `bun run build` all pass.
- Linked AC scenarios verified locally.
- PR merged into `dev` and feature verified on the Dev environment.
- Tech Lead signs off.

## Summary

| Sprint | Focus                              | BE cards | FE cards | BE Est | FE Est |
| ------ | ---------------------------------- | -------- | -------- | ------ | ------ |
| S0     | Scaffolding (TL)                   | -        | -        | -      | -      |
| S1     | `"Create SPK"` + Login             | 14       | 14       | 6.6d   | 10.0d  |
| S2     | `"Proses SPK"` + Audit             | 9        | 13       | 5.9d   | 8.8d   |
| S3     | UJ Tambahan + Edit + Detail        | 6        | 11       | 3.5d   | 7.7d   |
| S4     | Master Data                        | 8        | 9        | 4.3d   | 7.2d   |

BE1 averages ~5.1d per sprint against a 4-day ceiling; some Sprint 1 and Sprint 2 BE cards routinely slip one sprint. FE stays within capacity most sprints. These are planning signals, not commitments. Scope that overflows rolls forward without re-sizing.
