# Glossary

## Terral: Logistic Mine App

**Version:** 3.0.0  
**Date:** 2026-06-22  
**Author:** Tech Lead  
**Status:** Living Document

> The application is in Bahasa Indonesia. The code is in English. This glossary maps between the two. Read before working on any module.

Convention in this doc: Bahasa Indonesia terms that appear inside English prose are wrapped in quotes. Example: the column is `order_date`; the UI label is `"Tanggal Order"`.

---

## Table of Contents

1. [Domain Terms](#1-domain-terms)
2. [SPK Lifecycle and Documents](#2-spk-lifecycle-and-documents)
3. [Voucher and Uang Jalan](#3-voucher-and-uang-jalan)
4. [Roles and Access](#4-roles-and-access)
5. [System and Technical Terminology](#5-system-and-technical-terminology)
6. [Status Values Reference](#6-status-values-reference)
7. [Code-to-UI Mapping](#7-code-to-ui-mapping)

---

## 1. Domain Terms

### SPK (`"Surat Perintah Kerja"`)

Work Order. The core business document in Terral. Schema table: `work_orders`.

### Fieldman 1

Internal staff who creates work orders. Role code: `fieldman_1`.

### Fieldman 2

Internal staff who processes work orders after the trip. Role code: `fieldman_2`.

### Super Admin

Internal staff with the most permissions. Role code: `super_admin`.

### Pelanggan

`"Pelanggan"` = customer. Schema table: `customers`.

### Material

Cargo. Schema table: `materials`. `default_unit` is `ton` or `m3`.

### Lokasi

`"Lokasi"` = location. Schema table: `locations`. `type`: `origin`, `destination`, `bidirectional`.

### Kendaraan

`"Kendaraan"` = vehicle. Schema table: `vehicles`.

### Nopol

`"Nopol"` = license plate. Schema column: `plate_number`. Unique per vehicle.

### Sopir (UI label: `"Nama Sopir"`)

Driver. Schema table: `drivers`.

### Surat Jalan

`"Surat Jalan"` = delivery note. Schema column: `delivery_note_number`. Unique across work orders.

### Nomor DO

`"Nomor DO"` = delivery order. Schema column: `delivery_order_number`. Unique when present. Mandatory when `order_type = 'trucking_material'`.

### Jenis Order

`"Jenis Order"` = order type. Schema column: `order_type`. Values: `trucking_only`, `trucking_material`.

### Jenis Kendaraan

`"Jenis Kendaraan"` = vehicle type. Schema column: `vehicle_type`. Values: `internal`, `external`.

### Tanggal Order

`"Tanggal Order"` = order date. Schema column: `order_date`.

### Tanggal Selesai

`"Tanggal Selesai"` = completion date. Schema column: `completion_date` (on `work_order_volumes`).

## 2. SPK Lifecycle and Documents

### Status

Three values: `ongoing`, `ready_to_process`, `done`. Schema column: `work_orders.status`.

### No. SPK

`"No. SPK"` = work order number. Schema column: `work_order_number`. Format `YYMMDD-XXXX`. Unique, daily-reset counter.

### Display Number

The Done-state label. Schema column: `display_number`. Format `<OT>.<VT>.<work_order_number>`. `OT` is `TM` (trucking & material) or `TO` (trucking only). `VT` is `INT` (internal) or `EXT` (external). Example: `TM.INT.260110-0017`.

### Create SPK

Fieldman 1's first action. Opens a form with autocomplete-backed master-data fields and two uniqueness-validated text fields (`"No. Surat Jalan"` and `"Nomor DO"`).

### `"Simpan"` (button)

Local draft save. Serializes the current form state to `localStorage` under `terral:draft:<feature>:<scope>:<user_id>`. No API call.

### `"Kirim"` (button)

Real server submission. Maps to `POST /work-orders` (create) or `PATCH /work-orders/:id` (edit) or `PATCH /work-orders/:id/process` (final process). Clears the draft on success.

### `"Selesai"` (Fieldman 2 action on Ongoing list)

Transitions `ongoing -> ready_to_process`. Frees the assigned driver and vehicle in autocomplete.

### Proses SPK

Fieldman 2's three-section flow on Ready To Process. Section I is `"Detail SPK"` read-only with optional Edit SPK. Section II is `"Detail Volume"`. Section III is `"Lampiran SPK"`.

### `"Cetak"` (button)

Print. Opens `/print/work-orders/[id]` or `/print/vouchers/[id]` or `/print/additional-vouchers/[id]`. Triggers `window.print()`.

### Lampiran SPK

Section III. Categories (English enum -> UI label):

| Enum                       | UI label                                |
| -------------------------- | --------------------------------------- |
| `company_delivery_note`    | `"Surat Jalan Perusahaan"`              |
| `origin_delivery_note`     | `"Surat Jalan Asal (Quarry)"`           |
| `origin_sales_note`        | `"Surat Penjualan Asal (Quarry)"`       |
| `destination_receipt_note` | `"Surat Penerimaan Tujuan (Pelanggan)"` |
| `others`                   | `"Lain-Lain"`                           |

Four mandatory + one optional multi-file (`others`).

### Riwayat Pencairan

`"Riwayat Pencairan"` = redemption history. Lists every voucher redemption for an SPK. Columns in UI: `"Jenis Voucher"`, `"No. Voucher"`, `"Tanggal Cetak"`, `"Tanggal Pencairan"`, `"Status"`, `"Diterima Oleh"`.

## 3. Voucher and Uang Jalan

### Uang Jalan

`"Uang Jalan"` = travel allowance. Schema column: `travel_allowance_amount`.

### Uang Jalan Dimuka

`"Uang Jalan Dimuka"` = primary travel allowance. Checkbox on Create SPK: `has_travel_allowance`. Amount looked up from `travel_allowance_rates`.

### Uang Jalan Tambahan

`"Uang Jalan Tambahan"` = additional travel allowance. Added by Super Admin on an already-redeemed SPK. Creates a separate voucher with an independent QR.

### Voucher

Schema table: `vouchers`. `type` values: `primary`, `additional`.

### QR Token

Signed HMAC-SHA256 embedded in the QR image. One active token per voucher. Per AC-26.02, reprint does NOT invalidate the QR token — the same QR is reused unless QR-relevant fields change (Nominal Uang Jalan, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan).

### Redeem (Pencairan)

Client scans the QR. Voucher status transitions to `redeemed`. UI label for the action: `"Scan dan Klik OK untuk Menggunakan"`.

### Terbayar / Belum Terbayar

UI labels for voucher status. `"Terbayar"` = `status = 'redeemed'`. `"Belum Terbayar"` = `status in ('active', 'invalidated')`.

### Riwayat Pencairan

`"Redemption History"`. Two views over `voucher_redemptions`: a per-SPK panel opened from Detail SPK (AC-11.06) and the Cashier global list with roll-up totals (`GET /documents/voucher-redemptions`, US-28). The Cashier's post-login landing page.

### Scan Voucher

Cashier action that opens the device camera to read a voucher QR (AC-29.01). On decode, the scan lookup resolves the token to `"Informasi Voucher"`.

### Informasi Voucher

The read-only voucher summary the Cashier sees after scanning, before confirming redemption: Nama Sopir, No. Kendaraan, Lokasi Asal, Lokasi Tujuan, Tanggal Cetak, Total Uang Jalan (AC-29.02). Served by `GET /documents/vouchers/scan`.

### Dicairkan Oleh / Diterima Oleh

Redemption-history columns. `"Dicairkan Oleh"` = the Cashier who scanned/redeemed (`voucher_redemptions.redeemed_by -> users.name`). `"Diterima Oleh"` = the driver who received the cash (the SPK's `driver.name`).

## 4. Roles and Access

| UI Label        | Role code     | JWT claim |
| --------------- | ------------- | --------- |
| `"Fieldman 1"`  | `fieldman_1`  | `role`    |
| `"Fieldman 2"`  | `fieldman_2`  | `role`    |
| `"Super Admin"` | `super_admin` | `role`    |
| `"Kasir"`       | `cashier`     | `role`    |

`"Kasir"` is a voucher-redemption-only role: it scans voucher QR codes to redeem `"Uang Jalan"` and views `"Riwayat Pencairan"`. It has no access to SPK or master data. Lands on `"Pencairan Uang Jalan"` after login (AC-27.01).

### RBAC

Role-Based Access Control. Implemented in `src/middleware/rbac.ts`. See [technical-specs/09-authentication.md §9.4](technical-specs/09-authentication.md).

### Audit Trail

`"Audit Trail"` = audit log UI. Backs the `audit_logs` table. Super Admin only.

## 5. System and Technical Terminology

### MVP (Model-View-Presenter)

Frontend architectural pattern. Files split into `.api.ts`, `.presenter.ts`, `.view.tsx`.

### Per-Folder Service Boundaries

Backend modules each live under `src/modules/<service>/` and do not import one another's internals. Cross-service calls go through shared helpers in `lib/`.

### Next.js App Router

Next.js 16 routing where `src/app/` drives both UI pages and API Route Handlers.

### Bun

The runtime. Replaces Node.js. Provides native TypeScript, `bun:test`, `Bun.SQL`, `Bun.s3`, `Bun.password`.

### Drizzle ORM

The database layer. Schema in TypeScript at `src/db/schema/`. Migrations generated via `bun run db:generate`.

### Zod

Schema validation library. Zod schemas are the source of truth for all data shapes. Types derived with `z.infer<>`. Request and response schemas live in the owning endpoint folder (`src/modules/<service>/<endpoint>/<endpoint>.schema.ts`); cross-cutting enums live in `packages/shared/src/`.

### Draft (localStorage)

Client-side save for `"Simpan"`. See `src/lib/local-draft.ts` and [CODING_STANDARD.md §11](CODING_STANDARD.md).

### Redis

Three independent uses:

1. Daily counter `spk:counter:YYMMDD` for `work_order_number` generation.
2. Rate limit + refresh-token blacklist.
3. Master-data autocomplete cache.

### S3 Prefix

`dev/`, `test/`, `prod/`. Selected by the `S3_BUCKET_PREFIX` env variable.

### Scrum

The project methodology. Four sprints. Tasks pre-assigned by the Tech Lead at sprint planning. See [TASK_BREAKDOWN.md](TASK_BREAKDOWN.md).

## 6. Status Values Reference

### Work Order Status

| Value              | Meaning                                                                   |
| ------------------ | ------------------------------------------------------------------------- |
| `ongoing`          | Created by Fieldman 1. Visible on Ongoing list. Editable by role matrix.  |
| `ready_to_process` | Fieldman 2 clicked `"Selesai"`. Driver and vehicle available again.       |
| `done`             | Fieldman 2 submitted final `"Kirim"` on Proses SPK. `display_number` set. |

### Voucher Status

| Value         | Meaning                                                                                                                                                           |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `active`      | QR token valid. Can be reprinted (keeps same QR per AC-26.02; QR only refreshes when QR-relevant fields change).                                                  |
| `invalidated` | Historical record; QR token superseded when QR-relevant fields changed (Nominal UJ, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan). Cannot be redeemed. |
| `redeemed`    | Client scanned and redeemed. Cannot be reprinted.                                                                                                                 |

### Location Type

| Value           | Meaning                           |
| --------------- | --------------------------------- |
| `origin`        | Can be used only as Lokasi Asal   |
| `destination`   | Can be used only as Lokasi Tujuan |
| `bidirectional` | Can be used as either             |

## 7. Code-to-UI Mapping

Quick reference used by the UI to turn English column names into Bahasa Indonesia labels.

| Column                               | UI Label                             |
| ------------------------------------ | ------------------------------------ |
| `work_order_number`                  | `"No. SPK"`                          |
| `display_number`                     | `"No. SPK"` (with prefix in Done)    |
| `order_date`                         | `"Tanggal Order"`                    |
| `completion_date`                    | `"Tanggal Selesai"`                  |
| `order_type`                         | `"Jenis Order"`                      |
| `customer_id`                        | `"Nama Pelanggan"`                   |
| `material_id`                        | `"Nama Material"`                    |
| `origin_location_id`                 | `"Lokasi Asal"`                      |
| `destination_location_id`            | `"Lokasi Tujuan"`                    |
| `vehicle_type`                       | `"Jenis Kendaraan"`                  |
| `vehicle_id` / `plate_number`        | `"Nopol Kendaraan"`                  |
| `driver_id` / driver `name`          | `"Nama Sopir"`                       |
| `delivery_note_number`               | `"No. Surat Jalan"`                  |
| `delivery_order_number`              | `"Nomor DO"`                         |
| `has_travel_allowance`               | `"Uang Jalan Dimuka"` (checkbox)     |
| `travel_allowance_amount`            | `"Uang Jalan Dimuka"` (amount)       |
| additional voucher amount            | `"Uang Jalan Tambahan"`              |
| `loading_volume_tons`                | `"Volume Loading"` (Tonase column)   |
| `unloading_volume_tons`              | `"Volume Unloading"`                 |
| `loading_volume_m3`                  | `"Volume Loading"` (Kubikasi column) |
| `unloading_volume_m3`                | `"Volume Unloading"`                 |
| `volume_difference_tons`             | `"Selisih Volume"` (Tonase)          |
| `volume_difference_m3`               | `"Selisih Volume"` (Kubikasi)        |
| `status = 'redeemed'`                | `"Terbayar"`                         |
| `status in ('active','invalidated')` | `"Belum Terbayar"`                   |
