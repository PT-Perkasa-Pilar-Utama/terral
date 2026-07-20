# 07. Master Data

All master-data endpoints back the `"Create SPK"` autocomplete flow and the Sprint 4 management pages. `GET` is available to every authenticated role unless noted. Write access (`POST` / `PATCH` / `DELETE`) is `super_admin` only.

> **Implementation status.** Only the entity **list** endpoints (customers, materials, locations, vehicles, drivers) and `GET /travel-allowance-rates/lookup` are real. Every `POST` / `PATCH` / `DELETE`, the `travel-allowance-rates` list, all `users` endpoints, all `suppliers` endpoints, and the `categories` write endpoints are Sprint-0 scaffolds (the `categories` table and seed ship in Sprint 3 (TL prep) and the read-only `GET …?type=` list in BE-S3-15, to feed the customer and material pickers). The richer schemas below (auto-generated codes, category fields, import/export) are the Sprint 4 build target — not yet running. See the status tracker in [\_index.md](_index.md).

## Generic Shape

### GET /master-data/\<resource\>

List or autocomplete.

- Access: All authenticated roles.
- Query parameters:

| Param       | Type   | Default | Description                                                                                           |
| ----------- | ------ | ------- | ----------------------------------------------------------------------------------------------------- |
| `q`         | string | `""`    | Partial, case-insensitive match. Searchable fields vary by resource (see below). Drives autocomplete. |
| `is_active` | string | `true`  | `"false"` returns inactive rows; any other value (or omitted) means active.                           |
| `page`      | int    | `1`     | Min `1`.                                                                                              |
| `limit`     | int    | `20`    | Min `1`.                                                                                              |
| `sort`      | string | `asc`   | Master data default sorting is Ascending (A-Z) by natural key / name.                                 |

Resource-specific query parameters are documented per subsection.

Response 200: standard collection envelope (`data` array + `meta` with `page`, `limit`, `total`).

### POST /master-data/\<resource\>

- Access: `super_admin`. Response 201 with the created row.

### PATCH /master-data/\<resource\>/:id

- Access: `super_admin`. Body is a partial of the create body. Response 200 with the updated row.

### DELETE /master-data/\<resource\>/:id

Soft delete; sets `is_active = false`. Historical work orders keep referencing the row. Note: Master data allows recreation of soft-deleted items. Creating a new record with the same natural key as a soft-deleted record will create a new duplicate row (the `UNIQUE` constraint must be partial: `WHERE is_active = true`).

- Access: `super_admin`.
- Response 200:

```json
{ "success": true, "data": { "id": "uuid", "is_active": false } }
```

## Import / Export / Template Pattern

Every master-data resource exposes three additional endpoints for bulk operations (Sprint 4).

### GET /master-data/\<resource\>/template

Download a blank Excel template for bulk import.

- Access: `super_admin`.
- Response 200: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` with `Content-Disposition: attachment; filename="Template <Resource>.xlsx"`.

### POST /master-data/\<resource\>/import

Upload an Excel file to bulk-create rows.

- Access: `super_admin`.
- Content-Type: `multipart/form-data`. Field name: `file`.
- Validation (All-or-Nothing):
  - File extension must be `.xlsx` or `.xls`. Error: `INVALID_FILE_FORMAT` 400.
  - File size ≤ 5 MB. Error: `FILE_TOO_LARGE` 400.
  - If the file is empty (only headers), fail the entire import.
  - If ANY row fails validation (missing mandatory field, max length exceeded, foreign key not found in DB), fail the ENTIRE import with clear row-level errors.
  - Rows already present in the database (matched by natural key, exactly matching including spaces) will fail the ENTIRE import. Error: `DUPLICATE_IMPORT_DATA` 409.
- Response 201:

```json
{ "success": true, "data": { "imported": 42, "skipped": 0, "conflicts": [] } }
```

### GET /master-data/\<resource\>/export

Export the current active rows as an Excel file.

- Access: `super_admin`.
- Response 200: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` with `Content-Disposition: attachment; filename="<Resource>.xlsx"`.

---

## Customers (UI label: `"Pelanggan"`)

Path: `/master-data/customers`.

```json
{
  "id": "uuid",
  "code": "CUST0009",
  "name": "PT Pembangunan Berkah Indonesia",
  "inisial": "PBI",
  "category": "Perusahaan",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

`code` is auto-generated server-side in format `CUSTXXXX` (4-digit auto-increment, AC-18.09). It is not accepted in the request body.

### POST /master-data/customers

```json
{
  "name": "PT Pembangunan Berkah Indonesia",
  "inisial": "PBI",
  "category": "Perusahaan"
}
```

| Field      | Type   | Required | Notes                                                                                                          |
| ---------- | ------ | -------- | -------------------------------------------------------------------------------------------------------------- |
| `name`     | string | Yes      | Unique. Error: `DUPLICATE_CUSTOMER_NAME` 409                                                                   |
| `inisial`  | string | Yes      | Abbreviated display name used on SPK print. Unique (case-insensitive). Error: `DUPLICATE_CUSTOMER_INITIAL` 409 |
| `category` | string | Yes      | Value from categories resource (type=customer)                                                                 |

Errors:

| Code                         | HTTP | Condition                                 |
| ---------------------------- | ---- | ----------------------------------------- |
| `DUPLICATE_CUSTOMER_NAME`    | 409  | Name already exists                       |
| `DUPLICATE_CUSTOMER_INITIAL` | 409  | Initial already exists (case-insensitive) |

---

## Materials / Barang dan Jasa (UI label: `"Barang dan Jasa"`)

Path: `/master-data/materials`.

```json
{
  "id": "uuid",
  "code": "BMI-001",
  "name": "Abu Batu 0-5 MM EX BMI",
  "category": "Material Batu",
  "default_unit": "ton",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/materials

```json
{
  "code": "BMI-001",
  "name": "Abu Batu 0-5 MM EX BMI",
  "category": "Material Batu",
  "default_unit": "ton"
}
```

| Field          | Type                   | Required | Notes                                                                                               |
| -------------- | ---------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `code`         | string                 | Yes      | Client-supplied. Stored as uppercase. Case-insensitive unique. Error: `DUPLICATE_MATERIAL_CODE` 409 |
| `name`         | string                 | Yes      | Unique (case-insensitive). Error: `DUPLICATE_MATERIAL_NAME` 409                                     |
| `category`     | string                 | Yes      | Value from categories resource (type=material)                                                      |
| `default_unit` | `ton` \| `m3` \| `RIT` | Yes      |                                                                                                     |

Default category values (AC-19.03): `Material Batu`, `Material Pasir`, `Material Campuran`, `Jasa Angkut`.

Errors:

| Code                      | HTTP | Condition                              |
| ------------------------- | ---- | -------------------------------------- |
| `DUPLICATE_MATERIAL_CODE` | 409  | Code already exists (case-insensitive) |
| `DUPLICATE_MATERIAL_NAME` | 409  | Name already exists (case-insensitive) |

---

## Locations (UI label: `"Lokasi"`)

Path: `/master-data/locations`.

```json
{
  "id": "uuid",
  "code": "PBI-PL01",
  "name": "PLANT PBI SERPONG",
  "type": "bidirectional",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/locations

```json
{ "code": "PBI-PL01", "name": "PLANT PBI SERPONG", "type": "bidirectional" }
```

| Field  | Type                                         | Required                         |
| ------ | -------------------------------------------- | -------------------------------- |
| `code` | string                                       | Yes                              |
| `name` | string                                       | Yes                              |
| `type` | `origin` \| `destination` \| `bidirectional` | No (Defaults to `bidirectional`) |

Both `name` and `code` are independently unique (AC-20.10, AC-20.11). The same error code is returned for either.

Errors:

| Code                      | HTTP | Condition           |
| ------------------------- | ---- | ------------------- |
| `DUPLICATE_LOCATION_NAME` | 409  | Name already exists |
| `DUPLICATE_LOCATION_CODE` | 409  | Code already exists |

### GET /master-data/locations query parameters

In addition to the generic params:

- `q`: Searches `code` and `name`.

| Param  | Type   | Description                                                                                                             |
| ------ | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `type` | string | `origin`, `destination`, or `bidirectional`. Omit to return all types. Drives the asal/tujuan autocompletes (AC-02.04). |

---

## Suppliers / Pemasok (UI label: `"Pemasok"`)

Path: `/master-data/suppliers`. New in Sprint 4 (US-22).

```json
{
  "id": "uuid",
  "code": "SUPP0001",
  "name": "PT Tarabatuh Manunggal",
  "inisial": "TTM",
  "category": "Perusahaan",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

`code` is auto-generated server-side in format `SUPPXXXX` (AC-22.04). Not accepted in request body.

### POST /master-data/suppliers

```json
{
  "name": "PT Tarabatuh Manunggal",
  "inisial": "TTM",
  "category": "Perusahaan"
}
```

| Field      | Type   | Required | Notes                                          |
| ---------- | ------ | -------- | ---------------------------------------------- |
| `name`     | string | Yes      | Unique. Error: `DUPLICATE_SUPPLIER_NAME` 409   |
| `inisial`  | string | Yes      | Abbreviated display name                       |
| `category` | string | Yes      | Value from categories resource (type=supplier) |

Errors:

| Code                         | HTTP | Condition              |
| ---------------------------- | ---- | ---------------------- |
| `DUPLICATE_SUPPLIER_NAME`    | 409  | Name already exists    |
| `DUPLICATE_SUPPLIER_INITIAL` | 409  | Initial already exists |

### GET /master-data/suppliers query parameters

- `q`: Searches `code`, `name`, and `inisial`.

---

## Vehicles / Kendaraan (UI label: `"Kendaraan"`)

Path: `/master-data/vehicles`.

```json
{
  "id": "uuid",
  "plate_number": "B 9898 AKK",
  "vehicle_type": "external",
  "vehicle_category": "DTT BU",
  "length_cm": 640,
  "width_cm": 235,
  "height_cm": 170,
  "volume_m3": 25.56,
  "supplier_id": "uuid",
  "supplier_name": "PT Tarabatuh Manunggal",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/vehicles

```json
{
  "plate_number": "B 9898 AKK",
  "vehicle_type": "external",
  "vehicle_category": "DTT BU",
  "length_cm": 640,
  "width_cm": 235,
  "height_cm": 170,
  "volume_m3": 25.56,
  "supplier_id": "uuid"
}
```

| Field              | Type                     | Required        | Notes                                                                            |
| ------------------ | ------------------------ | --------------- | -------------------------------------------------------------------------------- |
| `plate_number`     | string                   | Yes             | Unique. Error: `DUPLICATE_VEHICLE_PLATE` 409                                     |
| `vehicle_type`     | `internal` \| `external` | Yes             |                                                                                  |
| `vehicle_category` | string                   | Yes             | One of: `DTT BU`, `DTT CDD`, `DTT GENJO`, `DTT GEARBOX`, `DTT ENGKEL` (AC-23.03) |
| `length_cm`        | int                      | No              |                                                                                  |
| `width_cm`         | int                      | No              |                                                                                  |
| `height_cm`        | int                      | No              |                                                                                  |
| `volume_m3`        | number                   | No              | Manually entered, not derived from dimensions (AC-23.02, AC-23.04)               |
| `supplier_id`      | uuid                     | When `external` | Must be omitted or null for `internal` (AC-23.05). Error: `MISSING_SUPPLIER` 422 |

Autocomplete filters out vehicles on an `ongoing` work order; reverses at `ready_to_process` (AC-06.03).

Errors:

| Code                      | HTTP | Condition                                      |
| ------------------------- | ---- | ---------------------------------------------- |
| `DUPLICATE_VEHICLE_PLATE` | 409  | Plate number already registered                |
| `MISSING_SUPPLIER`        | 422  | `vehicle_type = external` but no `supplier_id` |

### GET /master-data/vehicles query parameters

- `q`: Searches `plate_number`, `vehicle_category`, and `supplier_name`.
- `vehicle_type`: Optional, `"internal"` or `"external"`. Filters results to that `vehicle_type` only. Drives the Nopol Kendaraan autocomplete filter on Create/Edit SPK, which is disabled until Jenis Kendaraan is selected.

---

## Drivers / Sopir (UI label: `"Sopir"`)

Path: `/master-data/drivers`.

```json
{
  "id": "uuid",
  "code": "9001",
  "name": "BABAN FIRMANSYAH",
  "id_card_number": "3201011234567890",
  "driver_license_number": "B-0011223344",
  "phone": "0812-0000-0000",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

`code` is client-supplied, free-form (no fixed format). Must be unique.

### POST /master-data/drivers

```json
{
  "code": "9001",
  "name": "Yusuf",
  "id_card_number": "3201011234567890",
  "driver_license_number": "B-0011223344",
  "phone": "0812-0000-0000"
}
```

| Field                   | Type   | Required | Notes                                                 |
| ----------------------- | ------ | -------- | ----------------------------------------------------- |
| `code`                  | string | Yes      | Free-form. Unique. Error: `DUPLICATE_DRIVER_CODE` 409 |
| `name`                  | string | Yes      | Unique. Error: `DUPLICATE_DRIVER_NAME` 409            |
| `id_card_number`        | string | No       |                                                       |
| `driver_license_number` | string | No       |                                                       |
| `phone`                 | string | No       |                                                       |

Availability mirrors vehicles (AC-06.02).

Errors:

| Code                    | HTTP | Condition           |
| ----------------------- | ---- | ------------------- |
| `DUPLICATE_DRIVER_CODE` | 409  | Code already exists |
| `DUPLICATE_DRIVER_NAME` | 409  | Name already exists |

### GET /master-data/drivers query parameters

- `q`: Searches `code`, `name`, `id_card_number`, and `driver_license_number`.

---

## Travel Allowance Rates (UI label: `"Uang Jalan"`)

Path: `/master-data/travel-allowance-rates`.

```json
{
  "id": "uuid",
  "origin_location": { "id": "uuid", "code": "CIAN", "name": "Cianjur" },
  "destination_location": { "id": "uuid", "code": "CIAW", "name": "Ciawi" },
  "vehicle_category": "DTT BU",
  "amount": "500000.00",
  "currency": "IDR",
  "is_active": true
}
```

Rate is now keyed on `(origin_location_id, destination_location_id, vehicle_category)`. The `vehicle_category` field aligns with the vehicles resource.

### POST /master-data/travel-allowance-rates

```json
{
  "origin_location_id": "uuid",
  "destination_location_id": "uuid",
  "vehicle_category": "DTT BU",
  "amount": 500000,
  "currency": "IDR"
}
```

| Field                     | Type   | Required | Notes                                         |
| ------------------------- | ------ | -------- | --------------------------------------------- |
| `origin_location_id`      | uuid   | Yes      |                                               |
| `destination_location_id` | uuid   | Yes      |                                               |
| `vehicle_category`        | string | Yes      | One of the vehicle category values (AC-21.04) |
| `amount`                  | int    | Yes      | Non-negative.                                 |
| `currency`                | string | No       | Defaults to `IDR`.                            |

The triple `(origin, destination, vehicle_category)` must be unique where `is_active = true`. Error: `DUPLICATE_TRAVEL_ALLOWANCE_RULE` 409.

Errors:

| Code                              | HTTP | Condition                                                            |
| --------------------------------- | ---- | -------------------------------------------------------------------- |
| `DUPLICATE_TRAVEL_ALLOWANCE_RULE` | 409  | Origin, destination, and vehicle category combination already exists |

### GET /master-data/travel-allowance-rates query parameters

- `q`: Searches `origin_location.name`, `destination_location.name`, and `vehicle_category`.

### GET /master-data/travel-allowance-rates/lookup

Resolve the rate for a route.

Query: `?origin_location_id=<uuid>&destination_location_id=<uuid>&vehicle_category=<string>`

All three parameters are required. Response 200:

```json
{ "success": true, "data": { "amount": 500000, "currency": "IDR" } }
```

Errors:

| Code                               | HTTP | Condition                                |
| ---------------------------------- | ---- | ---------------------------------------- |
| `VALIDATION_ERROR`                 | 400  | Missing required query params            |
| `TRAVEL_ALLOWANCE_MAPPING_MISSING` | 404  | No active rule for this route + category |

---

## Users (UI label: `"User"`)

Path: `/master-data/users`. `super_admin` only for every verb (including list).

Read response (`password_hash` is never returned):

```json
{
  "id": "uuid",
  "name": "Super Admin 1",
  "username": "Admin1",
  "role": "super_admin",
  "is_active": true
}
```

### POST /master-data/users

```json
{ "name": "Andi Hidayat", "username": "Andi12", "password": "Andi123!", "role": "fieldman_1" }
```

| Field      | Type                                          | Required | Notes                                   |
| ---------- | --------------------------------------------- | -------- | --------------------------------------- |
| `name`     | string                                        | Yes      | Min length 1                            |
| `username` | string                                        | Yes      | Unique. Error: `DUPLICATE_USERNAME` 409 |
| `password` | string                                        | Yes      | Min length 8                            |
| `role`     | `fieldman_1` \| `fieldman_2` \| `super_admin` | Yes      |                                         |

`password` is hashed via `Bun.password.hash(..., { algorithm: 'bcrypt', cost: 12 })`. DELETE is soft deactivation (`is_active = false`, AC-17.08) and triggers force-logout.

Errors:

| Code                 | HTTP | Condition              |
| -------------------- | ---- | ---------------------- |
| `DUPLICATE_USERNAME` | 409  | Username already taken |

### POST /master-data/users/:id/force-logout

Invalidate every outstanding session for a user.

- Access: `super_admin`. No request body.

Response 200:

```json
{ "success": true, "data": { "user_id": "uuid", "invalidated_tokens": 1 } }
```

Server behavior: blacklist each active refresh-token `jti` in Redis and write an audit entry (`action = force_logout`, `entity_type = user`).

---

## Categories / Kategori (UI label: `"Manajemen Kategori"`)

Path: `/master-data/categories`. The table and seed land in Sprint 3 (TL prep) and the read-only `GET` list in BE-S3-15, to feed the customer and material category pickers; full CRUD (POST/PATCH/DELETE) is the Sprint 4 build (US-25, BE-S4-07). Manages the category value lists used across other master-data resources.

```json
{
  "id": "uuid",
  "type": "customer",
  "name": "Perusahaan",
  "is_active": true
}
```

`type` values and their UI labels (AC-25.01):

| `type`     | UI column label    |
| ---------- | ------------------ |
| `customer` | PELANGGAN          |
| `supplier` | PEMASOK            |
| `material` | BARANG DAN JASA    |
| `vehicle`  | KENDARAAN          |
| `unit`     | UNIT JUAL DAN BELI |

### GET /master-data/categories query parameters

In addition to the generic params:

- `q`: Searches all fields (`name`).

| Param  | Type   | Description                                |
| ------ | ------ | ------------------------------------------ |
| `type` | string | Filter by category type (e.g. `customer`). |

### POST /master-data/categories

```json
{ "type": "customer", "name": "Gabungan" }
```

| Field  | Type   | Required | Notes                                                              |
| ------ | ------ | -------- | ------------------------------------------------------------------ |
| `type` | string | Yes      | One of the type values above.                                      |
| `name` | string | Yes      | Unique per `type`. Error: `DUPLICATE_CATEGORY_NAME` 409 (AC-25.05) |

Errors:

| Code                      | HTTP | Condition                              |
| ------------------------- | ---- | -------------------------------------- |
| `DUPLICATE_CATEGORY_NAME` | 409  | Name already exists within this `type` |
