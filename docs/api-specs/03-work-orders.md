# 03. Work Orders (SPK)

All endpoints require authentication. Field-level edit permissions are enforced per role and per status. Authoritative matrix: [../technical-specs/06-data-model.md §6.5](../technical-specs/06-data-model.md).

## GET /work-orders

List work orders filtered by status.

- Access: `fieldman_1`, `fieldman_2`, `super_admin`
- Query params: see [01-conventions.md](01-conventions.md)

Response 200:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "work_order_number": "260110-0017",
      "display_number": null,
      "delivery_note_number": "2600018",
      "delivery_order_number": "260006",
      "customer": { "id": "uuid", "code": "PBI", "name": "PT Pembangunan Berkah Indonesia" },
      "order_type": "trucking_material",
      "vehicle_type": "internal",
      "order_date": "2026-01-10",
      "completion_date": null,
      "material": { "id": "uuid", "name": "Screening Item B" },
      "plate_number": "B 9898 AKK",
      "status": "ongoing",
      "travel_allowance_amount": 500000,
      "additional_travel_allowance_amount": 0,
      "primary_voucher_status": "active",
      "additional_voucher_status": null,
      "primary_voucher_id": "uuid",
      "additional_voucher_id": null,
      "created_at": "2026-01-10T09:15:00+07:00",
      "updated_at": null
    }
  ],
  "meta": { "page": 1, "total": 42, "limit": 20 }
}
```

`updated_at` is `null` on a freshly created SPK that has not been edited (AC-01.16). The first `PATCH /work-orders/:id` sets it. The UI renders the `"Updated Date"` column as empty when `updated_at` is `null`.

The Done list additionally populates `display_number` (e.g. `"TM.INT.260110-0017"`) and `completion_date`.

## POST /work-orders

Create a new work order in `ongoing` status. Triggered by Fieldman 1's `"Kirim"` click on the `"Create SPK"` page, after `"Simpan"` stored the draft to `localStorage`.

- Access: `fieldman_1` (AC-01.01 names Fieldman 1 as the sole actor; Super Admin has no `"Buat SPK (+)"` entry point per AC-13.07).
- Request body:

```json
{
  "order_date": "2026-01-10",
  "order_type": "trucking_material",
  "customer_id": "uuid",
  "material_id": "uuid",
  "origin_location_id": "uuid",
  "destination_location_id": "uuid",
  "vehicle_type": "internal",
  "vehicle_id": "uuid",
  "driver_id": "uuid",
  "delivery_note_number": "2600018",
  "delivery_order_number": "260006",
  "has_travel_allowance": true
}
```

| Field                     | Type    | Required                                                                           |
| ------------------------- | ------- | ---------------------------------------------------------------------------------- |
| `order_date`              | date    | Yes. Defaults to today in the UI.                                                  |
| `order_type`              | enum    | Yes. `trucking_only` or `trucking_material`.                                       |
| `customer_id`             | uuid    | Yes.                                                                               |
| `material_id`             | uuid    | Mandatory when `order_type = 'trucking_material'` (AC-01.17, AC-01.18).            |
| `origin_location_id`      | uuid    | Yes.                                                                               |
| `destination_location_id` | uuid    | Yes.                                                                               |
| `vehicle_type`            | enum    | Yes. `internal` or `external`.                                                     |
| `vehicle_id`              | uuid    | Yes.                                                                               |
| `driver_id`               | uuid    | Yes.                                                                               |
| `delivery_note_number`    | string  | Yes. Unique across work orders (AC-01.19).                                         |
| `delivery_order_number`   | string  | Mandatory when `order_type = 'trucking_material'`. Unique when present (AC-01.20). |
| `has_travel_allowance`    | boolean | Yes. When `true`, server looks up `travel_allowance_amount`.                       |

Server behavior:

1. Validate uniqueness of `delivery_note_number` and `delivery_order_number`.
2. If `has_travel_allowance`, look up `travel_allowance_rates` by `(origin_location_id, destination_location_id)`. Missing row returns `422 TRAVEL_ALLOWANCE_MAPPING_MISSING`.
3. Allocate `work_order_number` via Redis `INCR work-order:counter:YYMMDD` (Postgres `work_order_daily_counters` as fallback).
4. Insert `work_orders` row.
5. If `travel_allowance_amount > 0`, issue a primary `vouchers` row with a signed QR token.
6. Write audit log entry in the same transaction.

Response 201:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "work_order_number": "260110-0017",
    "display_number": null,
    "status": "ongoing",
    "order_date": "2026-01-10",
    "order_type": "trucking_material",
    "travel_allowance_amount": 500000,
    "primary_voucher_id": "uuid",
    "created_at": "2026-01-10T09:15:00+07:00"
  }
}
```

Errors:

| Code                               | HTTP | Condition                                                                                |
| ---------------------------------- | ---- | ---------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                 | 400  | Missing or invalid fields                                                                |
| `DUPLICATE_DELIVERY_NOTE_NUMBER`   | 409  | Message `"No. Surat Jalan sudah terpakai"` (AC-01.19)                                    |
| `DUPLICATE_DELIVERY_ORDER_NUMBER`  | 409  | Message `"No. DO sudah terpakai"` (AC-01.20)                                             |
| `DUPLICATE_ENTRY`                  | 409  | Both numbers duplicate. Message `"No. Surat Jalan dan No. DO sudah terpakai"` (AC-01.21) |
| `TRAVEL_ALLOWANCE_MAPPING_MISSING` | 422  | No `travel_allowance_rates` row for the pair                                             |

## POST /work-orders/check-duplicate

Pre-submit uniqueness probe for `delivery_note_number` and `delivery_order_number`. The `"Create SPK"` and `"Edit SPK"` forms call this before `"Kirim"` to surface duplicates inline (AC-01.19, AC-01.20, AC-01.21). `POST /work-orders` and `PATCH /work-orders/:id` re-run the same checks authoritatively.

- Access: `fieldman_1`, `fieldman_2`, `super_admin`
- Request body:

```json
{
  "delivery_note_number": "2600018",
  "delivery_order_number": "260006",
  "exclude_work_order_id": "uuid"
}
```

| Field                   | Type   | Required | Description                                                    |
| ----------------------- | ------ | -------- | -------------------------------------------------------------- |
| `delivery_note_number`  | string | Yes      | Min length 1.                                                  |
| `delivery_order_number` | string | No       | Nullable.                                                      |
| `exclude_work_order_id` | uuid   | No       | Exclude this work order from the check (used by `"Edit SPK"`). |

Response 200 (no duplicates):

```json
{
  "success": true,
  "data": {
    "delivery_note_number": "2600018",
    "delivery_order_number": "260006",
    "is_duplicate_delivery_note": false,
    "is_duplicate_delivery_order": false
  }
}
```

When a duplicate exists the endpoint throws the same conflict errors as `POST /work-orders`: `DUPLICATE_DELIVERY_NOTE_NUMBER`, `DUPLICATE_DELIVERY_ORDER_NUMBER`, or `DUPLICATE_ENTRY` (both) — all `409`.

## GET /work-orders/:id

Full detail for the `"View SPK"` and `"Proses SPK"` pages.

- Access: All authenticated roles

Response 200 (abbreviated):

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "work_order_number": "260110-0017",
    "display_number": "TM.INT.260110-0017",
    "status": "done",
    "order_date": "2026-01-10",
    "order_type": "trucking_material",
    "customer": { "id": "uuid", "code": "PBI", "name": "..." },
    "material": { "id": "uuid", "code": "SCR-B", "name": "Screening Item B" },
    "origin_location": { "id": "uuid", "name": "Ciamis" },
    "destination_location": { "id": "uuid", "name": "Cianjur" },
    "vehicle_type": "internal",
    "vehicle": { "id": "uuid", "plate_number": "B 9898 AKK" },
    "driver": { "id": "uuid", "name": "Yusuf" },
    "delivery_note_number": "2600018",
    "delivery_order_number": "260006",
    "has_travel_allowance": true,
    "travel_allowance_amount": 500000,
    "additional_travel_allowance_amount": 100000,
    "total_travel_allowance_amount": 600000,
    "primary_voucher": {
      "id": "uuid",
      "status": "redeemed",
      "reprint_count": 0,
      "issued_at": "2026-01-10T09:15:00+07:00",
      "redeemed_at": "2026-01-10T10:00:00+07:00"
    },
    "additional_voucher": {
      "id": "uuid",
      "status": "active",
      "amount": 100000,
      "issued_at": "2026-01-10T12:30:00+07:00"
    },
    "volume": {
      "completion_date": "2026-01-11",
      "volume_unit": "ton",
      "density_tons": 1.4,
      "density_m3": 1,
      "loading_volume_tons": 35,
      "unloading_volume_tons": 34,
      "loading_volume_m3": 25,
      "unloading_volume_m3": 24.29,
      "volume_difference_tons": 1,
      "volume_difference_m3": 0.71
    },
    "attachments": [
      {
        "id": "uuid",
        "category": "surat_jalan_perusahaan",
        "original_name": "surat_jalan_perusahaan.pdf",
        "mime_type": "application/pdf",
        "size_bytes": 2048576,
        "download_url": "<presigned>",
        "uploaded_at": "2026-01-11T16:15:00+07:00"
      }
    ],
    "voucher_redemptions": [
      {
        "id": "uuid",
        "type": "primary",
        "voucher_number": "V-260110-0017",
        "amount": 500000,
        "reprint_count": 0,
        "issued_at": "2026-01-10T09:15:00+07:00",
        "status": "redeemed",
        "redeemed_at": "2026-01-10T10:00:00+07:00",
        "received_by_name": "Dadan Mukthar",
        "redeemed_by_name": "Officer A"
      },
      {
        "id": "uuid",
        "type": "additional",
        "voucher_number": "V-260110-0017-T1",
        "amount": 100000,
        "reprint_count": 0,
        "issued_at": "2026-01-10T12:30:00+07:00",
        "status": "active",
        "redeemed_at": null,
        "received_by_name": "Dadan Mukthar",
        "redeemed_by_name": null
      }
    ],
    "total_vouchers_count": 2,
    "total_redemptions_count": 1,
    "total_redeemed_amount": 500000,
    "created_at": "2026-01-10T09:15:00+07:00",
    "updated_at": "2026-01-11T16:20:00+07:00",
    "completed_at": "2026-01-11T16:20:00+07:00"
  }
}
```

`volume` and `attachments` are null or empty until Fieldman 2 fills Section II and III. Category labels for the UI come from the mapping in [../technical-specs/06-data-model.md §`WORK_ORDER_ATTACHMENTS`](../technical-specs/06-data-model.md).

`voucher_redemptions` plus the `total_*` fields back the per-SPK `"Riwayat Pencairan"` panel opened from Detail SPK (AC-11.06). Each row maps to a table column: `type` -> `"Jenis Voucher"` (`"Voucher UJ"` / `"Voucher UJ Tambahan"`), `voucher_number` -> `"No. Voucher"`, `issued_at` -> `"Tanggal Cetak"`, `redeemed_at` -> `"Tanggal Pencairan"`, `status` -> `"Terbayar"`/`"Belum Terbayar"`, `received_by_name` -> `"Diterima Oleh"` (driver), `redeemed_by_name` -> `"Dicairkan Oleh"` (the Officer who scanned). Voucher status pills follow AC-11.04/AC-11.05. The same shape is served, unscoped to a single SPK, by `GET /documents/voucher-redemptions` for the Officer global `"Riwayat Pencairan"` (US-28); see [04-documents.md](04-documents.md).

## PATCH /work-orders/:id

Edit the work order. Accepts a partial payload. Maps to the `"Edit SPK"` `"Kirim"` click, after `"Simpan"` stored the draft to `localStorage`.

- Access: `fieldman_1`, `fieldman_2`, `super_admin`

Server behavior:

- Rejects fields outside the caller's role-and-status edit scope with `403 FORBIDDEN` and lists the disallowed fields in `details[]`. See [../technical-specs/06-data-model.md §6.5](../technical-specs/06-data-model.md).
- Re-validates uniqueness on `delivery_note_number` and `delivery_order_number` if present.
- If `origin_location_id` or `destination_location_id` change and `has_travel_allowance = true`, re-lookup `travel_allowance_amount` (AC-03.03 behavior).
- If the work order's primary voucher is `status = 'redeemed'`, any attempt to change `has_travel_allowance` or `travel_allowance_amount` returns `403 FORBIDDEN` (unless the work order's status is `done`, in which case Super Admin is permitted to edit `has_travel_allowance`, `travel_allowance_amount`, and `additional_travel_allowance_amount` directly for historical correction; this only updates the database columns and leaves the vouchers' redemption records untouched).
- Writes audit log per changed field (AC-10.16).

Response 200:

```json
{ "success": true, "data": { "id": "uuid", "updated_at": "..." } }
```

Errors:

| Code                              | HTTP | Condition                                                        |
| --------------------------------- | ---- | ---------------------------------------------------------------- |
| `FORBIDDEN`                       | 403  | Role + status combination disallows one or more submitted fields |
| `DUPLICATE_DELIVERY_NOTE_NUMBER`  | 409  | Collides with another work order                                 |
| `DUPLICATE_DELIVERY_ORDER_NUMBER` | 409  | Collides                                                         |
| `INVALID_TRANSITION`              | 422  | Body attempts to change `status` directly (not supported here)   |

## POST /work-orders/:id/submit

Fieldman 2 `"Selesai"` action on the Ongoing list. Transitions `ongoing -> ready_to_process` and frees the assigned driver and vehicle for autocomplete (AC-06.01, AC-06.02, AC-06.03, AC-13.06).

- Access: `fieldman_2`

Response 200:

```json
{
  "success": true,
  "data": { "id": "uuid", "status": "ready_to_process", "submitted_at": "2025-01-01T00:00:00Z" }
}
```

Errors:

| Code                 | HTTP | Condition                   |
| -------------------- | ---- | --------------------------- |
| `INVALID_TRANSITION` | 422  | Work order not in `ongoing` |

## PATCH /work-orders/:id/process

Fieldman 2 final `"Kirim"` on the `"Proses SPK"` footer. Transitions `ready_to_process -> done`, upserts the volume payload, and sets `display_number` (AC-09.06, AC-09.09).

- Access: `fieldman_2`
- Request body:

```json
{
  "volume": {
    "completion_date": "2026-01-11",
    "volume_unit": "ton",
    "density_tons": 1.4,
    "density_m3": 1,
    "loading_volume_tons": 35,
    "unloading_volume_tons": 34
  }
}
```

Server computes `loading_volume_m3`, `unloading_volume_m3`, `volume_difference_tons`, `volume_difference_m3` and validates that every mandatory attachment category is present (AC-09.06 precondition).

`display_number` is composed as `<order_type_code>.<vehicle_type_code>.<work_order_number>` where `order_type_code` is `TM` for `trucking_material` or `TO` for `trucking_only`, and `vehicle_type_code` is `INT` for `internal` or `EXT` for `external`. The four valid prefixes are therefore `TM.INT`, `TM.EXT`, `TO.INT`, `TO.EXT` (AC-09.09).

Response 200:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "done",
    "display_number": "TM.INT.260110-0017",
    "completed_at": "2026-01-11T16:20:00+07:00"
  }
}
```

Errors:

| Code                          | HTTP | Condition                                           |
| ----------------------------- | ---- | --------------------------------------------------- |
| `INVALID_TRANSITION`          | 422  | Work order not in `ready_to_process`                |
| `ATTACHMENT_CATEGORY_MISSING` | 422  | A mandatory category is missing                     |
| `VALIDATION_ERROR`            | 400  | `volume.*` incomplete or outside the allowed values |

## POST /work-orders/:id/additional-travel-allowance

Super Admin adds `"Uang Jalan Tambahan"`. Creates a new `vouchers` row with `type = 'additional'` and an independent QR token (AC-05.02, AC-05.03).

> **Status: SCAFFOLD.** This endpoint currently returns a hardcoded mock response and does not yet persist a voucher or run the preconditions below. The contract documented here is the target the scaffold will be replaced with (see `docs/TASK_BREAKDOWN.md`). The current scaffold accepts `super_admin` only and validates the `amount` field.

- Access: `super_admin`
- Request body:

```json
{ "amount": 100000 }
```

Server behavior:

1. Reject with `409 PRIMARY_VOUCHER_NOT_REDEEMED` when the primary voucher status is not `redeemed` (`"Penambah UJ"` only appears when status is `"Terbayar"` per AC-05.01).
2. Reject with `409 ADDITIONAL_VOUCHER_EXISTS` when a non-invalidated additional voucher already exists for this work order (only one active additional voucher at a time; reprint is a separate flow).
3. Insert a new `vouchers` row with `type = additional`, `status = active`, fresh QR token.
4. Write audit log entry with `action = add_additional_allowance`.

Response 201:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "additional_voucher_id": "uuid",
    "additional_travel_allowance_amount": 100000,
    "total_travel_allowance_amount": 600000
  }
}
```

Errors:

| Code                           | HTTP | Condition                                                                 |
| ------------------------------ | ---- | ------------------------------------------------------------------------- |
| `VALIDATION_ERROR`             | 400  | `amount` missing, zero, or negative                                       |
| `FORBIDDEN`                    | 403  | Caller is not `super_admin`                                               |
| `NOT_FOUND`                    | 404  | Work order does not exist                                                 |
| `PRIMARY_VOUCHER_NOT_REDEEMED` | 409  | Primary voucher status is not `redeemed` (AC-05.01 precondition)          |
| `ADDITIONAL_VOUCHER_EXISTS`    | 409  | A non-invalidated additional voucher already exists. Use reprint instead. |

## POST /work-orders/:id/attachments

Upload a `"Lampiran SPK"` file. Multipart.

- Access: `fieldman_2`, `super_admin`
- Form fields:

| Field      | Type   | Required | Description                                                                                                                     |
| ---------- | ------ | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `category` | string | Yes      | One of: `surat_jalan_perusahaan`, `surat_jalan_asal`, `surat_penjualan_asal`, `surat_penerimaan_tujuan`, `others`.              |
| `file`     | file   | Yes      | PDF or image. Max 10 MB. Replacing an existing `is_current` in the same `(category, original_name)` tuple increments `version`. |

Response 201 (the upload response is the only attachment shape that carries `version`):

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "category": "surat_jalan_perusahaan",
    "original_name": "surat_jalan_perusahaan.pdf",
    "version": 1,
    "uploaded_at": "2026-01-11T16:15:00+07:00"
  }
}
```

## GET /work-orders/:id/attachments

List current-version attachments with fresh presigned download URLs (TTL 5 minutes).

Response 200:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "category": "surat_jalan_perusahaan",
      "original_name": "surat_jalan_perusahaan.pdf",
      "mime_type": "application/pdf",
      "size_bytes": 2048576,
      "download_url": "<presigned>",
      "uploaded_at": "2026-01-11T16:15:00+07:00"
    }
  ]
}
```

## DELETE /work-orders/:id/attachments/:attachmentId

Soft-delete (`is_current = false`). Allowed only for the `others` category (the four mandatory categories can be replaced by a new upload but not deleted).

- Access: `fieldman_2`, `super_admin`

Response 204: No content.

Errors:

| Code        | HTTP | Condition                                                  |
| ----------- | ---- | ---------------------------------------------------------- |
| `FORBIDDEN` | 403  | Category is mandatory                                      |
| `NOT_FOUND` | 404  | Attachment does not exist or belongs to another work order |
