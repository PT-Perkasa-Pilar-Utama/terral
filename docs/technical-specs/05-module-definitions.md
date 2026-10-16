# 5. Module Definitions

## 5.1 Backend Module Structure

Every module under `src/modules/<service>/` has three shared files at its root plus one folder per HTTP endpoint. The endpoint folder owns everything the endpoint needs: handler, service, Zod schema, and test.

```
src/modules/<service>/
  <service>.route.ts           # named RBAC-wrapped handlers, consumed by app/api/v1/.../route.ts
  <service>.repository.ts      # all Drizzle queries for the module (shared across endpoints)
  <service>.schema.ts          # shared base entity schema(s) + module-local enums

  <endpoint>/                  # one folder per HTTP endpoint
    <endpoint>.handler.ts      # Next.js route-handler body: parse, call service, respond
    <endpoint>.service.ts      # business logic, transactions, audit writes
    <endpoint>.schema.ts       # request + response Zod + OpenAPI operation descriptor
    <endpoint>.test.ts         # unit tests for the service (AAA, mock db/client)
```

Four files per endpoint folder. Simple endpoints keep a one-liner service; uniformity beats special cases.

### Example: `work-orders`

```
src/modules/work-orders/
  work-orders.route.ts
  work-orders.repository.ts
  work-orders.schema.ts                        # workOrderSchema, workOrderStatusSchema, orderTypeSchema, vehicleTypeSchema

  create/
    create.handler.ts
    create.service.ts
    create.schema.ts
    create.test.ts
  list/
    list.handler.ts
    list.service.ts
    list.schema.ts
    list.test.ts
  detail/
    detail.handler.ts
    detail.service.ts
    detail.schema.ts
    detail.test.ts
  update/
    update.handler.ts
    update.service.ts
    update.schema.ts
    update.test.ts
  submit/
    submit.handler.ts
    submit.service.ts
    submit.schema.ts
    submit.test.ts
  process/
    process.handler.ts
    process.service.ts
    process.schema.ts
    process.test.ts
  additional-travel-allowance/
    additional-travel-allowance.handler.ts
    additional-travel-allowance.service.ts
    additional-travel-allowance.schema.ts
    additional-travel-allowance.test.ts
  attachments-upload/
    attachments-upload.handler.ts
    attachments-upload.service.ts
    attachments-upload.schema.ts
    attachments-upload.test.ts
  attachments-list/
    attachments-list.handler.ts
    attachments-list.service.ts
    attachments-list.schema.ts
    attachments-list.test.ts
  attachments-delete/
    attachments-delete.handler.ts
    attachments-delete.service.ts
    attachments-delete.schema.ts
    attachments-delete.test.ts
```

### Where each thing lives

- **`<service>.schema.ts`** (module root): the entity shape used by multiple endpoints (e.g. `workOrderSchema`), module-local enums, derived types. Endpoint schemas compose on top of this.
- **`<service>.repository.ts`** (module root): Drizzle queries. Shared across endpoints. Every method accepts an optional `tx` so callers can pass an open transaction.
- **`<endpoint>/<endpoint>.schema.ts`**: request body, query params, path params, response DTO, and the OpenAPI operation descriptor for this endpoint only.
- **`<endpoint>/<endpoint>.service.ts`**: the business function that powers this endpoint. Transactions and audit writes live here.
- **`<endpoint>/<endpoint>.handler.ts`**: the Next.js route-handler body. Parses input, calls the service, shapes the response.
- **`<endpoint>/<endpoint>.test.ts`**: unit tests for the endpoint's service (handler and route tests optional).

## 5.2 Next.js Route Handler Wiring

The Next.js App Router does not use `createRoute()` or any framework-level metadata. Route handlers are plain functions. RBAC is applied with `withRbac` at the module-root `<service>.route.ts`, which exports named wrapped handlers. The `src/app/api/v1/<path>/route.ts` files re-export those named handlers as the HTTP verbs they serve.

### Endpoint handler

```typescript
// src/modules/work-orders/create/create.handler.ts
import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { createWorkOrderRequestSchema } from "./create.schema";
import { createWorkOrderService } from "./create.service";
import { jsonOk, jsonError } from "@/lib/http";

export async function createWorkOrderHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  const body = await req.json().catch(() => null);
  const parsed = createWorkOrderRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Data tidak valid", 400, parsed.error.flatten());
  }
  const row = await createWorkOrderService(parsed.data, user.id);
  return jsonOk(row, 201);
}
```

### RBAC wrapping at the module root

```typescript
// src/modules/work-orders/work-orders.route.ts
import { withRbac } from "@/middleware/rbac";
import { createWorkOrderHandler } from "./create/create.handler";
import { listWorkOrdersHandler } from "./list/list.handler";
import { getWorkOrderHandler } from "./detail/detail.handler";
import { updateWorkOrderHandler } from "./update/update.handler";
import { submitWorkOrderHandler } from "./submit/submit.handler";
import { processWorkOrderHandler } from "./process/process.handler";
import { addAdditionalAllowanceHandler } from "./additional-travel-allowance/additional-travel-allowance.handler";
import { uploadAttachmentHandler } from "./attachments-upload/attachments-upload.handler";
import { listAttachmentsHandler } from "./attachments-list/attachments-list.handler";
import { deleteAttachmentHandler } from "./attachments-delete/attachments-delete.handler";

export const listWorkOrders = withRbac(
  ["fieldman_1", "fieldman_2", "super_admin"],
  listWorkOrdersHandler,
);
export const createWorkOrder = withRbac(["fieldman_1"], createWorkOrderHandler);
export const getWorkOrder = withRbac(
  ["fieldman_1", "fieldman_2", "super_admin"],
  getWorkOrderHandler,
);
export const updateWorkOrder = withRbac(
  ["fieldman_1", "fieldman_2", "super_admin"],
  updateWorkOrderHandler,
);
export const submitWorkOrder = withRbac(["fieldman_2"], submitWorkOrderHandler);
export const processWorkOrder = withRbac(["fieldman_2"], processWorkOrderHandler);
export const addAdditionalAllowance = withRbac(["super_admin"], addAdditionalAllowanceHandler);
export const uploadAttachment = withRbac(["fieldman_2", "super_admin"], uploadAttachmentHandler);
export const listAttachments = withRbac(
  ["fieldman_1", "fieldman_2", "super_admin"],
  listAttachmentsHandler,
);
export const deleteAttachment = withRbac(["fieldman_2", "super_admin"], deleteAttachmentHandler);
```

`updateWorkOrder` is intentionally gated to all three roles at the handler level because the same `PATCH /work-orders/:id` route serves both `"Edit SPK"` (Ongoing, Fieldman 1) and `"Edit Section I"` (Ready To Process, Fieldman 2). The service layer narrows this by inspecting the work order's current status and the caller's role, then rejects any submitted field outside the role+status edit scope per [06-data-model.md §6.5](06-data-model.md). See §5.9 for the field-level matrix.

### Next.js route files

```typescript
// src/app/api/v1/work-orders/route.ts
export {
  listWorkOrders as GET,
  createWorkOrder as POST,
} from "@/modules/work-orders/work-orders.route";
```

```typescript
// src/app/api/v1/work-orders/[id]/route.ts
export {
  getWorkOrder as GET,
  updateWorkOrder as PATCH,
} from "@/modules/work-orders/work-orders.route";
```

```typescript
// src/app/api/v1/work-orders/[id]/submit/route.ts
export { submitWorkOrder as POST } from "@/modules/work-orders/work-orders.route";
```

Dynamic path params in Next.js 15+ are async (Next 16 keeps this behavior):

```typescript
// src/modules/work-orders/detail/detail.handler.ts
export async function getWorkOrderHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await ctx.params;
  const row = await getWorkOrderService(id);
  return jsonOk(row);
}
```

## 5.3 OpenAPI and Scalar

Next.js has no built-in OpenAPI support. Terral uses:

- `@asteasolutions/zod-to-openapi` to derive OpenAPI 3.1 components and operations from Zod schemas.
- `@scalar/nextjs-api-reference` to render the API reference UI.

### Per-endpoint operation descriptor

Each endpoint schema file exports its Zod schemas plus a plain object describing the operation.

```typescript
// src/modules/work-orders/create/create.schema.ts
import { z } from "zod";
import { workOrderSchema } from "../work-orders.schema";
import { orderTypeSchema, vehicleTypeSchema } from "@terral/shared";

export const createWorkOrderRequestSchema = z
  .object({
    order_date: z.string().date(),
    order_type: orderTypeSchema,
    customer_id: z.string().uuid(),
    material_id: z.string().uuid().optional(),
    origin_location_id: z.string().uuid(),
    destination_location_id: z.string().uuid(),
    vehicle_type: vehicleTypeSchema,
    vehicle_id: z.string().uuid(),
    driver_id: z.string().uuid(),
    delivery_note_number: z.string().min(1),
    delivery_order_number: z.string().optional(),
    has_travel_allowance: z.boolean(),
  })
  .refine(
    (v) => v.order_type !== "trucking_material" || (v.material_id && v.delivery_order_number),
    {
      message: "Material dan Nomor DO wajib diisi untuk Trucking & Material",
      path: ["material_id"],
    },
  );

export type CreateWorkOrderInput = z.infer<typeof createWorkOrderRequestSchema>;

export const createWorkOrderResponseSchema = z.object({
  success: z.literal(true),
  data: workOrderSchema,
});

export const createWorkOrderOperation = {
  method: "post" as const,
  path: "/work-orders",
  tags: ["Work Orders"],
  summary: "Create a work order (Kirim action from Fieldman 1)",
  request: {
    body: {
      required: true,
      content: { "application/json": { schema: createWorkOrderRequestSchema } },
    },
  },
  responses: {
    201: {
      description: "Created",
      content: { "application/json": { schema: createWorkOrderResponseSchema } },
    },
    400: { description: "Validation error" },
    409: { description: "Duplicate delivery note or order number" },
    422: { description: "Travel allowance mapping missing" },
  },
};
```

### Central registry and spec generator

```typescript
// src/lib/openapi.ts
import {
  OpenAPIRegistry,
  OpenApiGeneratorV31,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

// Import every endpoint operation.
import { createWorkOrderOperation } from "@/modules/work-orders/create/create.schema";
import { listWorkOrdersOperation } from "@/modules/work-orders/list/list.schema";
// ... every other endpoint

const registry = new OpenAPIRegistry();
registry.registerPath(createWorkOrderOperation);
registry.registerPath(listWorkOrdersOperation);
// ... register every other endpoint

export function buildOpenApiDocument() {
  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: "3.1.0",
    info: { title: "Terral API", version: "1.0.0" },
    servers: [{ url: "/api/v1" }],
  });
}
```

### Serve the JSON and the Scalar UI

```typescript
// src/app/api/v1/docs/openapi.json/route.ts
import { buildOpenApiDocument } from "@/lib/openapi";
export const GET = () => Response.json(buildOpenApiDocument());
```

```typescript
// src/app/api/v1/docs/route.ts
import { ApiReference } from "@scalar/nextjs-api-reference";
export const GET = ApiReference({
  configuration: {
    url: "/api/v1/docs/openapi.json",
    title: "Terral API",
    theme: "default",
  },
});
```

Visiting `/api/v1/docs` loads the Scalar reference UI, which pulls the spec from `/api/v1/docs/openapi.json`.

## 5.4 Frontend Feature Pattern (MVP)

```
src/features/<feature>/
  <feature>.api.ts           # apiClient calls (Model)
  <feature>.presenter.ts     # useXxxPresenter() hook
  <feature>.view.tsx         # JSX only; consumes the presenter
```

Rules:

- Views contain JSX only. No `fetch`, no Zod parsing, no `useEffect` business logic.
- Presenters own state, effects, and event handlers. Exported as `useXxxPresenter()`.
- API modules own every call to the backend and return `{ ok, data } | { ok: false, error }`.

## 5.5 Module Inventory

| Service     | Folder                 | Responsibilities                                                                                                                                                                                                                                                                       |
| ----------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth        | `modules/auth/`        | Login, logout, refresh, cookie handling                                                                                                                                                                                                                                                |
| Work Orders | `modules/work-orders/` | SPK CRUD, status transitions, work-order-number generation, travel allowance lookup, additional allowance, attachments                                                                                                                                                                 |
| Audit       | `modules/audit/`       | Audit log helper (imported by other services), Audit Trail query, XLSX export                                                                                                                                                                                                          |
| Storage     | `modules/storage/`     | S3 upload, presigned download                                                                                                                                                                                                                                                          |
| Documents   | `modules/documents/`   | QR token lifecycle, SPK + voucher print HTML, Cashier scan lookup + redeem, global `"Riwayat Pencairan"` list                                                                                                                                                                          |
| Master Data | `modules/master-data/` | Sub-modules for customers, materials, locations, vehicles, drivers, travel-allowance-rates, users                                                                                                                                                                                      |
| Reporting   | `modules/reporting/`   | Read-only report queries over `done` SPKs for five `"Rekapitulasi"` reports (pembelian jasa angkut, pembelian material, penjualan material, penjualan jasa angkut, uang jalan), cascading filter-option resolution, Total aggregation, and single-sheet XLSX export. Super Admin only. |
| Health      | `modules/health/`      | `/health`, `/health/db`, `/health/redis`, `/health/s3`, `/health/services`                                                                                                                                                                                                             |

Master Data sub-modules (e.g. `modules/master-data/customers/`) follow the same root-plus-endpoint-folders layout.

**Reporting** is a deep read module: callers hit a small surface (per-report list, filter-options, export) while the module hides the SPK-join, the `done`-only + date-window scoping, cascading dependency between filters, the `(SATU)` vs `BEBERAPA / SEMUA` column-collapse rule, and Total recomputation. It owns no tables; it reads `work_orders`, `work_order_volumes`, and master data, and reuses the Audit module's XLSX writer for export (writing a `report_export` audit entry per export). Purchase/sale financial columns are emitted empty pending the next-phase finance module; the Uang Jalan report instead shows `work_orders.travel_allowance_amount`, which is sourced today. The full interface (filter contract, date-window validation, column-hide semantics, export shape) is specified in [13-reporting-strategy.md](13-reporting-strategy.md); other docs cite it rather than restate it.

## 5.6 Work Order Status State Machine

```mermaid
stateDiagram-v2
    [*] --> ongoing : Fieldman 1 submits the Create SPK form (Kirim click, POST /work-orders)
    ongoing --> ready_to_process : Fieldman 2 clicks "Selesai" (POST /work-orders/:id/submit)
    ready_to_process --> done : Fieldman 2 submits the Proses SPK flow (Kirim click, PATCH /work-orders/:id/process)
    done --> [*]

    ongoing --> ongoing : "Edit SPK" by Fieldman 1 or Super Admin; additional travel allowance by Super Admin
    ready_to_process --> ready_to_process : Edit Section I (pencil) by Fieldman 2 or Super Admin
    done --> done : Edit (Fieldman 2 or Super Admin) within role-scoped fields (AC-10.04 to AC-10.07)
```

Rules:

- Only Fieldman 2 can transition `ongoing -> ready_to_process` via the `"Selesai"` action on the Ongoing list (AC-06.01).
- Only Fieldman 2 can transition `ready_to_process -> done` via the `"Proses SPK"` footer `"Kirim"` (AC-09.06).
- On `done`, the server sets `display_number = <OT>.<VT>.<work_order_number>` where `OT` is `TM` for `trucking_material` and `TO` for `trucking_only`, `VT` is `INT` for `internal` and `EXT` for `external` (AC-09.09). The original `work_order_number` is never mutated.
- Invalid transitions return `422 INVALID_TRANSITION`.

## 5.7 Voucher State Machine

Each work order holds at most one active primary voucher (`type = primary`) and one active additional voucher (`type = additional`). Each voucher has its own QR and its own lifecycle.

```mermaid
stateDiagram-v2
    [*] --> active : Voucher issued (QR token generated)
    active --> invalidated : QR-relevant field changed (fresh QR issued)
    active --> redeemed : Cashier scans QR and confirms (POST /documents/vouchers/:id/redeem)
    redeemed --> [*]
    invalidated --> [*]
```

Rules:

- QR tokens are single-use, signed with HMAC-SHA256 over `voucher.id + nonce`, scoped by server secret (`QR_HMAC_SECRET`).
- Reprint (POST /documents/vouchers/:id/reprint) is allowed only while the voucher is `active`. **Per AC-26.02, simple reprint does NOT change the QR token — only increments `reprint_count`.** QR token is refreshed only when QR-relevant fields change (Nominal Uang Jalan, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan).
- Redemption is a Cashier action (US-29). The Cashier scans the QR in-app; `GET /documents/vouchers/scan` resolves the token to `"Informasi Voucher"`, then `POST /documents/vouchers/:id/redeem` sets `redeemed`, stamps `redeemed_by = <cashier>`, and flips the Detail SPK pill to `"Terbayar"` (AC-29.03, AC-29.05).
- Redeeming is allowed only while the voucher is `active`. Redeeming an already-`redeemed` voucher returns `ALREADY_REDEEMED` (`"Voucher uang jalan sudah dicairkan"`, AC-29.06); an `invalidated` token or a non-voucher QR returns `NOT_FOUND`/`QR_INVALIDATED` (`"Voucher uang jalan tidak ditemukan"`, AC-29.07, AC-29.08). An already-redeemed voucher cannot be reprinted; the `"Reprint Voucher UJ"` menu item disappears.
- Every redemption is exposed in `"Riwayat Pencairan"` for all roles — the Cashier global list (`GET /documents/voucher-redemptions`, US-28) and the per-SPK panel in `GET /work-orders/:id` (AC-29.04).
- Primary and additional vouchers redeem independently (AC-12.05).

## 5.8 The `"Simpan"` and `"Kirim"` Contract (localStorage draft pattern)

`"Simpan"` is a local-only draft save. `"Kirim"` is the backend mutation.

### `"Create SPK"` (Fieldman 1)

| Action                    | Effect                                                                                                                             | API?      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | --------- |
| User opens `"Create SPK"` | Form loads draft from `localStorage` key `terral:draft:work-orders:create:<user_id>` if present.                                   | No        |
| Click `"Simpan"`          | Form state serialized to the draft key. Toast: `"SPK berhasil disimpan. Lanjut Kirim SPK"` (AC-01.04). `"Kirim"` button activates. | No        |
| Click `"Kirim"`           | `POST /api/v1/work-orders`. On success, draft cleared. Toast: `"SPK berhasil dikirim"`. `"Cetak"` activates. (AC-01.07, AC-01.08.) | Yes       |
| Click `"Cetak"`           | Opens `/print/work-orders/<id>` which triggers `window.print()` for SPK + voucher.                                                 | Read-only |
| Click `"Kembali"`         | Navigate back to `/work-orders/ongoing`.                                                                                           | No        |

Duplicate checks on `delivery_note_number` and `delivery_order_number` run on the `"Kirim"` POST only, not on `"Simpan"` (AC-01.19, AC-01.20, AC-01.21).

### `"Edit SPK"` (Fieldman 1, Fieldman 2, Super Admin)

| Action                       | Effect                                                                                                                              | API?      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------- |
| User opens `"Edit SPK"`      | Form pre-filled from the server's work-order detail. Draft applied on top if `terral:draft:work-orders:edit:<id>:<user_id>` exists. | Yes (GET) |
| Click a field's pencil icon  | Local-only. Field becomes editable; icon swaps to the checkmark (AC-07.05, AC-07.06, AC-10.09, AC-10.10).                           | No        |
| Click the field's check icon | Local-only. Field locks with the new value.                                                                                         | No        |
| Click `"Simpan"`             | Form state serialized to the draft key. Toast: `"SPK berhasil disimpan"` (AC-10.12).                                                | No        |
| Click `"Kirim"`              | `PATCH /api/v1/work-orders/:id` with the diff. Draft cleared. Toast: `"Perubahan SPK berhasil dikirim"` (AC-10.14).                 | Yes       |

### `"Proses SPK"` (Fieldman 2 on Ready To Process)

- Section II volumes stay in the draft until `"Kirim"`: `terral:draft:work-orders:process:<work_order_id>:section2`.
- Section III files upload to the backend on file select (`POST /api/v1/work-orders/:id/attachments`); files are not safe to hold in `localStorage`. The server is the source of truth for attachments.
- Footer `"Simpan"` serializes volumes to the draft key. Toast: `"Data SPK berhasil disimpan"`.
- Footer `"Kirim"` sends `PATCH /api/v1/work-orders/:id/process` with the volume payload. The server validates that every mandatory attachment category is present. Draft cleared. Status transitions to `done`.

### Draft key hygiene

- Draft keys are per-user (`<user_id>`) so a shared workstation does not leak drafts between Fieldmans.
- Logout clears every `terral:draft:*` key for the outgoing user.
- Token expiry clears the drafts on next login.

## 5.9 Field-Level Edit Permissions

Authoritative matrix in [06-data-model.md §6.5](06-data-model.md). Every cell cites the AC that authorizes it.

High-level:

- `"Jenis Order"` (`order_type`) and `"Uang Jalan Dimuka"` (`has_travel_allowance`, `travel_allowance_amount`) are Super Admin only (AC-10.02, AC-10.06).
- Fieldman 1's edit scope on Ongoing is limited to `order_date`, `customer_id`, `material_id`, `origin_location_id`, `destination_location_id`, `vehicle_type`, `vehicle_id`, `driver_id`, `delivery_note_number`, `delivery_order_number` (AC-10.02).
- Fieldman 2's Section I edit (Ready) excludes `order_type`, `driver_id`, `delivery_note_number`, `delivery_order_number`, `has_travel_allowance`, `travel_allowance_amount` (AC-07.04).

## 5.10 Business Rules

### 5.10.1 Work Order Number Generation (`YYMMDD-XXXX`)

- Format `YYMMDD-IIII`. Date computed in `Asia/Jakarta`. Counter resets to `0001` at 00:00 WIB.
- Primary store: Redis `INCR work-order:counter:YYMMDD` with TTL 48 h.
- Fallback: `SELECT ... FOR UPDATE` on `work_order_daily_counters(counter_date, next_number)`.
- The counter is not compensated on a failed transaction. Gaps are acceptable.

### 5.10.2 Display Number Prefix on `done`

```
display_number = "<OT>.<VT>." + work_order_number
  where OT = "TM" if order_type = "trucking_material" else "TO"
        VT = "INT" if vehicle_type = "internal"      else "EXT"
```

The original `work_order_number` is never mutated (AC-09.09).

### 5.10.3 Travel Allowance Lookup and Recompute

- On `"Kirim"` of `"Create SPK"`, if `has_travel_allowance = true`, the server looks up `travel_allowance_rates` by `(origin_location_id, destination_location_id)`. Missing row returns `422 TRAVEL_ALLOWANCE_MAPPING_MISSING`.
- On `PATCH /work-orders/:id`, when `origin_location_id` or `destination_location_id` change and the primary voucher is `active` or `invalidated`, update `travel_allowance_amount` from the lookup. If the primary voucher is `redeemed`, the stored amount is still updated but no new primary voucher is issued (AC-10.06).

### 5.10.4 Volume Conversion (Ton vs M3)

```
loading_volume_m3      = loading_volume_tons * density_m3 / density_tons
unloading_volume_m3    = unloading_volume_tons * density_m3 / density_tons
volume_difference_tons = loading_volume_tons - unloading_volume_tons
volume_difference_m3   = (loading_volume_tons - unloading_volume_tons) * density_m3 / density_tons
```

Derived values are computed server-side on `PATCH /work-orders/:id/process` and displayed read-only (AC-08.03, AC-08.04, AC-08.05).

### 5.10.5 Attachment Categories

Four mandatory single-file categories and one multi-file open category (`others`). Mandatory categories must have exactly one `is_current = true` row before the final `"Kirim"` transitions the SPK to `done` (AC-09.03).

### 5.10.6 Role Landing Page

Fieldman 1, Fieldman 2, and Super Admin land on `/work-orders/ongoing` after login; their sidebar shows Work Order (SPK), plus Audit Trail and Master Data for Super Admin. The `cashier` role lands on `"Pencairan Uang Jalan"` and its sidebar shows only that page — no SPK or master-data access (AC-27.01, US-27).

### 5.10.7 Audit Log Write Discipline

- Every mutation calls `auditService.log(tx, { ... })` inside the same `db.transaction()` as the business write.
- `before_state` / `after_state` contain only the changed fields plus `id`.
- `ip_address` comes from `X-Forwarded-For` or the socket peer.
- A failed audit write rolls back the parent transaction.

### 5.10.8 Health Endpoints

- `GET /api/v1/health` aggregates DB, Redis, S3, and each module.
- `GET /api/v1/health/db`, `/redis`, `/s3` each check one dependency.
- `GET /api/v1/health/services` returns per-module status. Each module exposes a small `probe()` in its service layer for the aggregator to call.

Health returns HTTP 200 when healthy, HTTP 503 when any critical dependency is unreachable. Full shape in [../api-specs/09-system.md](../api-specs/09-system.md).
