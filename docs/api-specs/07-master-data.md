# 07. Master Data

All master-data endpoints back the `"Create SPK"` autocomplete flow. `GET` is available to every authenticated role. Write access (`POST` / `PATCH` / `DELETE`) is `super_admin` only.

> **Implementation status.** Only the entity **list** endpoints (customers, materials, locations, vehicles, drivers) and `GET /travel-allowance-rates/lookup` are real. Every `POST` / `PATCH` / `DELETE`, the `travel-allowance-rates` list, and all `users` endpoints are still Sprint-0 scaffolds returning hardcoded mock responses. See the status tracker in [\_index.md](_index.md).
>
> **Scope.** The schemas below are the lean MVP shape that is actually implemented (the Zod schemas in `src/modules/master-data/master-data.schema.ts` are the source of truth). A richer model — `category`/`prefix` fields, server-generated codes, `suppliers`, `vehicle-categories`, vehicle dimensions, location `customer_id`/`jenis`/`hanya_asal`, driver `code` — is **planned (AC-17 through AC-24) and not yet built**. It is captured at the end of this file under [Planned enhancements](#planned-enhancements-not-yet-implemented).

## Generic Shape

### GET /master-data/<resource>

List or autocomplete.

- Access: All authenticated roles.
- Query parameters:

| Param       | Type   | Default | Description                                                                 |
| ----------- | ------ | ------- | --------------------------------------------------------------------------- |
| `q`         | string | `""`    | Partial, case-insensitive match on `code` / `name`. Drives autocomplete.    |
| `is_active` | string | `true`  | `"false"` returns inactive rows; any other value (or omitted) means active. |
| `page`      | int    | `1`     | Min `1`.                                                                    |
| `limit`     | int    | `20`    | Min `1`.                                                                    |

Resource-specific query parameters are documented per subsection. `users` and `travel-allowance-rates` lists do not expose the `q`/`is_active` filters in their current scaffold.

Response 200: standard collection envelope (`data` array + `meta` with `page`, `limit`, `total`).

### POST /master-data/<resource>

- Access: `super_admin`. Response 201 with the created row.

### PATCH /master-data/<resource>/:id

- Access: `super_admin`. Body is a partial of the create body. Response 200 with the updated row.

### DELETE /master-data/<resource>/:id

Soft delete; sets `is_active = false`. Historical work orders keep referencing the row.

- Access: `super_admin`.
- Response 200 (not 204):

```json
{ "success": true, "data": { "id": "uuid", "is_active": false } }
```

## Customers (UI label: `"Pelanggan"`)

Path: `/master-data/customers`.

```json
{
  "id": "uuid",
  "code": "CUST0009",
  "name": "PT Pembangunan Berkah Indonesia",
  "address": "Jl. Sudirman No. 1, Jakarta",
  "contact": "Bapak Budi 0812-9000-0001",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/customers

```json
{
  "code": "CUST0009",
  "name": "PT Pembangunan Berkah Indonesia",
  "address": "Jl. Sudirman No. 1, Jakarta",
  "contact": "Bapak Budi 0812-9000-0001"
}
```

| Field     | Type   | Required |
| --------- | ------ | -------- |
| `code`    | string | Yes      |
| `name`    | string | Yes      |
| `address` | string | No       |
| `contact` | string | No       |

## Materials (UI label: `"Material"`)

Path: `/master-data/materials`.

```json
{
  "id": "uuid",
  "code": "BMI-001",
  "name": "Abu Batu 0-5 MM EX BMI",
  "default_unit": "ton",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/materials

```json
{ "code": "BMI-001", "name": "Abu Batu 0-5 MM EX BMI", "default_unit": "ton" }
```

| Field          | Type          | Required |
| -------------- | ------------- | -------- |
| `code`         | string        | Yes      |
| `name`         | string        | Yes      |
| `default_unit` | `ton` \| `m3` | Yes      |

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

| Field  | Type                                         | Required |
| ------ | -------------------------------------------- | -------- |
| `code` | string                                       | Yes      |
| `name` | string                                       | Yes      |
| `type` | `origin` \| `destination` \| `bidirectional` | Yes      |

### GET /master-data/locations query parameters

In addition to the generic params:

| Param  | Type   | Description                                                                                                             |
| ------ | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `type` | string | `origin`, `destination`, or `bidirectional`. Omit to return all types. Drives the asal/tujuan autocompletes (AC-02.04). |

## Vehicles (UI label: `"Kendaraan"`)

Path: `/master-data/vehicles`.

```json
{
  "id": "uuid",
  "plate_number": "B 9898 AKK",
  "vehicle_type": "external",
  "capacity": "12 ton",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/vehicles

```json
{ "plate_number": "B 9898 AKK", "vehicle_type": "external", "capacity": "12 ton" }
```

| Field          | Type                     | Required |
| -------------- | ------------------------ | -------- |
| `plate_number` | string                   | Yes      |
| `vehicle_type` | `internal` \| `external` | Yes      |
| `capacity`     | string                   | No       |

`capacity` is optional human-readable text. Autocomplete filters out vehicles attached to an `ongoing` work order; the filter reverses when the SPK moves to `ready_to_process` (AC-06.03).

## Drivers (UI label: `"Sopir"`)

Path: `/master-data/drivers`.

```json
{
  "id": "uuid",
  "name": "BABAN FIRMANSYAH",
  "id_card_number": "3201011234567890",
  "driver_license_number": "B-0011223344",
  "phone": "0812-0000-0000",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/drivers

```json
{
  "name": "Yusuf",
  "id_card_number": "3201011234567890",
  "driver_license_number": "B-0011223344",
  "phone": "0812-0000-0000"
}
```

| Field                   | Type   | Required |
| ----------------------- | ------ | -------- |
| `name`                  | string | Yes      |
| `id_card_number`        | string | No       |
| `driver_license_number` | string | No       |
| `phone`                 | string | No       |

Availability rules mirror vehicles (AC-06.02).

## Travel Allowance Rates (UI label: `"Uang Jalan"`)

Path: `/master-data/travel-allowance-rates`.

```json
{
  "id": "uuid",
  "origin_location": { "id": "uuid", "code": "CIAN", "name": "Cianjur" },
  "destination_location": { "id": "uuid", "code": "CIAW", "name": "Ciawi" },
  "amount": "500000.00",
  "currency": "IDR",
  "is_active": true
}
```

`amount` is returned as a numeric string. There is no `created_at` / `updated_at` on this read shape.

### POST /master-data/travel-allowance-rates

```json
{
  "origin_location_id": "uuid",
  "destination_location_id": "uuid",
  "amount": 500000,
  "currency": "IDR"
}
```

| Field                     | Type   | Required | Notes              |
| ------------------------- | ------ | -------- | ------------------ |
| `origin_location_id`      | uuid   | Yes      |                    |
| `destination_location_id` | uuid   | Yes      |                    |
| `amount`                  | int    | Yes      | Non-negative.      |
| `currency`                | string | No       | Defaults to `IDR`. |

### GET /master-data/travel-allowance-rates/lookup

Resolve the rate for a route, used by the `"Create SPK"` flow when computing `travel_allowance_amount`.

Query: `?origin_location_id=<uuid>&destination_location_id=<uuid>` plus **at least one** of:

- `vehicle_category_id=<uuid>`
- `vehicle_id=<uuid>`
- `plate_number=<string>`

Omitting all three is a `VALIDATION_ERROR` (400). Response 200:

```json
{ "success": true, "data": { "amount": 500000, "currency": "IDR" } }
```

`amount` is returned as an integer here (contrast with the numeric-string `amount` on the list shape).

| Code               | HTTP | Condition                                   |
| ------------------ | ---- | ------------------------------------------- |
| `VALIDATION_ERROR` | 400  | Missing required ids or no vehicle selector |

## Users (UI label: `"User"`)

Path: `/master-data/users`. `super_admin` only for every verb (including list).

Read response (`password_hash` is never returned, AC-17.01):

```json
{
  "id": "uuid",
  "name": "Super Admin 1",
  "username": "Admin1",
  "role": "super_admin",
  "is_active": true
}
```

The read shape carries no `created_at` / `updated_at`.

### POST /master-data/users

```json
{ "name": "Andi Hidayat", "username": "Andi12", "password": "Andi123!", "role": "fieldman_1" }
```

| Field      | Type                                          | Required | Notes        |
| ---------- | --------------------------------------------- | -------- | ------------ |
| `name`     | string                                        | Yes      | Min length 1 |
| `username` | string                                        | Yes      | Min length 1 |
| `password` | string                                        | Yes      | Min length 8 |
| `role`     | `fieldman_1` \| `fieldman_2` \| `super_admin` | Yes      |              |

- `password` is hashed via `Bun.password.hash(..., { algorithm: 'bcrypt', cost: 12 })`.
- DELETE is soft deactivation (`is_active = false`, AC-17.08) and triggers force-logout of the target user.

### POST /master-data/users/:id/force-logout

Invalidate every outstanding session for a user. Used by Super Admin when changing a user's role or deactivating a user (see [../technical-specs/09-authentication.md §9.5](../technical-specs/09-authentication.md)).

- Access: `super_admin`. Path param: `id` is the target user id. No request body.

Response 200:

```json
{ "success": true, "data": { "user_id": "uuid", "invalidated_tokens": 1 } }
```

Server behavior: blacklist each active refresh-token `jti` in Redis (`SET auth:refresh:blacklist:<jti> 1 EX <remaining_seconds>`) and write an audit entry (`action = force_logout`, `entity_type = user`). The next request from those sessions returns `401 UNAUTHORIZED`.

---

## Planned enhancements (not yet implemented)

The following were specified in earlier drafts against AC-17 through AC-24 but are **not present in the current schemas or routes**. They are retained here as the forward design target, not as a description of running behavior. Do not integrate against them yet.

- **Server-generated codes.** `customers.code` (`CUSTXXXX`), `suppliers.code` (`SUPPXXXX`), `materials.code` (`[PREFIX]-XXX`), `locations.code` (`[PREFIX]-[TYPE]XX`), `drivers.code` (`9XXX`) auto-generated server-side with per-prefix auto-increment. Today `code` is a required client-supplied field on customers/materials/locations and absent on drivers.
- **Customer category + prefix.** `category` (`PERUSAHAAN` / `PERORANGAN`), `prefix` (uppercased, unique) and the errors `DUPLICATE_CUSTOMER_NAME`, `DUPLICATE_CUSTOMER_PREFIX` (AC-18.\*).
- **Material category + RIT unit.** `category` (`MATERIAL BATU`, `MATERIAL PASIR`, `MATERIAL CAMPURAN`, `JASA ANGKUT`), `prefix`, and `default_unit = RIT` for `JASA ANGKUT` (AC-19.\*).
- **Location ownership.** `customer_id`, `jenis` (`Plant`/`QR`/`SP`/`TB`), `hanya_asal` flag and the `[PREFIX]-[TYPE]XX` code scheme (AC-20.\*).
- **Suppliers resource.** `/master-data/suppliers` (`code`, `name`, `category`, `DUPLICATE_SUPPLIER_NAME`) (AC-22.\*).
- **Vehicle categories resource.** `/master-data/vehicle-categories` (`DTT GENJO`, `DTT GEARBOX`, `DTT BU`, `DT CDD`, `DT ENGKEL`).
- **Vehicle enrichment.** `vehicle_category_id`, `supplier_id` (required for `external`), dimensions `length`/`width`/`height`, computed `volume`, plus `INVALID_VEHICLE_TYPE` / `MISSING_SUPPLIER` errors (AC-23.\*).
- **Travel-allowance per vehicle category.** Rate keyed on `(origin, destination, vehicle_category_id)` with `DUPLICATE_TRAVEL_ALLOWANCE_RULE` and `TRAVEL_ALLOWANCE_MAPPING_MISSING` / `VEHICLE_NOT_FOUND` on lookup. Today the rate is keyed on `(origin, destination)` only and the lookup vehicle selector is accepted but does not yet narrow by category.
- **Name-uniqueness errors.** `DUPLICATE_CUSTOMER_NAME`, `DUPLICATE_SUPPLIER_NAME`, `DUPLICATE_DRIVER_NAME`, `DUPLICATE_VEHICLE_PLATE`, `DUPLICATE_USERNAME` (the scaffolded writes do not enforce uniqueness yet).
