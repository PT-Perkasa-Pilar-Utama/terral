# 07. Master Data

All master-data endpoints support the `"Create SPK"` autocomplete flow. CRUD write access is limited to `super_admin` and is delivered in Sprint 4. `GET` is available to every authenticated role.

The pattern below is identical for every master-data resource. Only fields differ.

## Generic Shape

### GET /master-data/<resource>

List or autocomplete.

- Access: All authenticated roles.
- Query parameters:

| Param       | Type   | Description                                                               |
| ----------- | ------ | ------------------------------------------------------------------------- |
| `q`         | string | Partial, case-insensitive match on `code` or `name`. Drives autocomplete. |
| `is_active` | bool   | Default `true`. Super Admin passes `false` when managing inactive rows.   |
| `page`      | int    | Default `1`                                                               |
| `limit`     | int    | Default `20`, max `100`                                                   |

Resource-specific query parameters are documented in each subsection below.

Response 200: standard collection envelope with the resource's shape.

### POST /master-data/<resource>

- Access: `super_admin`

### PATCH /master-data/<resource>/:id

- Access: `super_admin`

### DELETE /master-data/<resource>/:id

Soft delete; sets `is_active = false`. Historical work orders keep referencing the row.

- Access: `super_admin`
- Response: 204 No Content.

## Customers (UI label: `"Pelanggan"`)

Path: `/master-data/customers`.

```json
{
  "id": "uuid",
  "code": "CUST0009",
  "name": "PT Pembangunan Berkah Indonesia",
  "category": "PERUSAHAAN",
  "address": "Jl. Sudirman No. 1, Jakarta",
  "contact": "Bapak Budi 0812-9000-0001",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

- `code` is auto-generated server-side with format `CUSTXXXX` (zero-padded auto-increment). AC-18.04.
- `category` is `PERUSAHAAN` or `PERORANGAN`. AC-18.02.
- `name` is unique case-insensitive (AC-18.05).
- Create body accepts a separate `prefix` field (e.g. `"PBI"`) used to derive the location code prefix. `prefix` is stored uppercase (AC-18.08) and unique case-insensitive across customers (AC-18.06, AC-18.07).

### POST /master-data/customers

Request body:

```json
{
  "name": "PBI Jaya",
  "category": "PERUSAHAAN",
  "prefix": "PBI",
  "address": "Jl. Sudirman No. 1, Jakarta",
  "contact": "Bapak Budi 0812-9000-0001"
}
```

Errors:

| Code                        | HTTP | Condition                                            |
| --------------------------- | ---- | ---------------------------------------------------- |
| `DUPLICATE_CUSTOMER_NAME`   | 409  | `name` already exists (case-insensitive). AC-18.05.  |
| `DUPLICATE_CUSTOMER_PREFIX` | 409  | `prefix` already used by another customer. AC-18.06. |

## Materials (UI label: `"Material"`, AC-19.\*)

Path: `/master-data/materials`.

```json
{
  "id": "uuid",
  "code": "BMI-001",
  "name": "Abu Batu 0-5 MM EX BMI",
  "category": "MATERIAL BATU",
  "default_unit": "ton",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

- `code` is auto-generated with format `[PREFIX]-XXX` where `PREFIX` is provided by the client (AC-19.05) and `XXX` is a per-prefix auto-increment.
- `code` prefix is stored uppercase (AC-19.07) and is case-insensitive for uniqueness (AC-19.06).
- `category` values: `MATERIAL BATU`, `MATERIAL PASIR`, `MATERIAL CAMPURAN`, `JASA ANGKUT` (AC-19.03).
- `default_unit` is `ton`, `m3`, or `RIT` (driven by category; defaults to `ton` for materials and `RIT` for `JASA ANGKUT`).

### POST /master-data/materials

Request body:

```json
{
  "prefix": "BMI",
  "name": "Abu Batu 0-5 MM EX BMI",
  "category": "MATERIAL BATU",
  "default_unit": "ton"
}
```

## Locations (UI label: `"Lokasi"`, AC-20.\*)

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

Code format: `[PREFIX]-[TYPE]XX` where:

- `PREFIX` is the customer's location prefix (e.g. `PBI`, `ADM`, `BAJS`).
- `TYPE` is one of: `PL` (Plant), `QR` (Quarry), `SP` (Stockpile), `TB` (Tok Bangunan).
- `XX` is zero-padded auto-increment per `(prefix, type)` (AC-20.06).

`type` values: `origin`, `destination` (cannot have both at create time) — the UI toggles between `"Hanya Lokasi Asal"` and opens both dropdowns. The `type` field is determined by checking the `hanya_asal` flag during lookup.

### POST /master-data/locations

Request body:

```json
{
  "name": "Plant PBI Serpong",
  "customer_id": "uuid",
  "jenis": "Plant",
  "hanya_asal": false
}
```

- `customer_id` references `customers.id`. AC-20.02.
- `jenis` values: `Plant`, `QR`, `SP`, `TB`. AC-20.06.
- `hanya_asal` is a boolean flag. If true, the location is returned only as `origin` in autocomplete; never as `destination` (AC-20.04, AC-20.05).

### GET /master-data/locations query parameters

In addition to the generic params, locations accepts:

| Param  | Type   | Description                                                                                                                                                                                                                     |
| ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type` | string | `origin`, `destination`, or `bidirectional`. Use `origin,bidirectional` (comma-separated) to populate the `"Lokasi Asal"` autocomplete; `destination,bidirectional` for `"Lokasi Tujuan"` (AC-02.04). Omit to return all types. |

## Travel Allowance Rates (UI label: `"Uang Jalan"`, AC-21.\*)

Path: `/master-data/travel-allowance-rates`.

```json
{
  "id": "uuid",
  "origin_location": { "id": "uuid", "code": "BMI-QR01", "name": "Q BUKIT MUTIARA INDONESIA" },
  "destination_location": { "id": "uuid", "code": "PBI-PL03", "name": "PLANT PBI JATIASIH" },
  "vehicle_category": { "id": "uuid", "name": "DTT GEARBOX" },
  "amount": 750000,
  "currency": "IDR",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

Unique: `(origin_location_id, destination_location_id, vehicle_category_id)` where `is_active = true`. AC-21.04.

### POST /master-data/travel-allowance-rates

Request body (AC-21.02):

```json
{
  "origin_location_id": "uuid",
  "destination_location_id": "uuid",
  "vehicle_category_id": "uuid",
  "amount": 750000,
  "currency": "IDR"
}
```

Errors:

| Code                              | HTTP | Condition                                                                          |
| --------------------------------- | ---- | ---------------------------------------------------------------------------------- |
| `DUPLICATE_TRAVEL_ALLOWANCE_RULE` | 409  | Active row for `(origin, destination, vehicle_category)` already exists. AC-21.04. |

### GET /master-data/travel-allowance-rates/lookup

Query: `?origin_location_id=<uuid>&destination_location_id=<uuid>` with at least one of:

- `vehicle_category_id=<uuid>`
- `vehicle_id=<uuid>` (lookups the vehicle to find its category)
- `plate_number=<string>` (lookups the vehicle to find its category)

Response 200:

```json
{ "success": true, "data": { "amount": 500000, "currency": "IDR" } }
```

Errors:

| Code                               | HTTP | Condition                                       |
| ---------------------------------- | ---- | ----------------------------------------------- |
| `TRAVEL_ALLOWANCE_MAPPING_MISSING` | 422  | No active row for the given tuple (AC-21.04).   |
| `VEHICLE_NOT_FOUND`                | 404  | Vehicle not found by vehicle_id or plate_number |

## Vehicles (UI label: `"Kendaraan"`, AC-23.\*)

Path: `/master-data/vehicles`.

Response table columns (AC-23.01):

- Nopol Kendaraan (`plate_number`)
- P (CM) (`length`)
- L (CM) (`width`)
- T (CM) (`height`)
- Volume (M3) (`volume`)
- Kategori Kendaraan (`vehicle_category.name`)
- Jenis Kendaraan (`vehicle_type`)
- Nama Pemasok Kendaraan (`supplier.name` or `null` for `internal`)
- Actions

```json
{
  "id": "uuid",
  "plate_number": "B 9898 AKK",
  "vehicle_type": "external",
  "vehicle_category_id": "uuid",
  "supplier_id": "uuid",
  "length": 640,
  "width": 235,
  "height": 170,
  "volume": "25.560",
  "capacity": "12 ton",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

- `vehicle_type` is `internal` or `external`. AC-23.06.
- `vehicle_category_id` references `vehicle_categories.id`. AC-23.02.
- `supplier_id` references `suppliers.id` (required for `external` only, `null` for `internal`). AC-23.05.
- Dimensions are required for all vehicles (P, L, T in cm).
- `capacity` is optional human-readable text.
- Unique: `plate_number`. Autocomplete filters out vehicles attached to an `ongoing` work order (AC-06.03 reverses the filter when the SPK moves to `ready_to_process`).

Categories: `DTT GENJO`, `DTT GEARBOX`, `DTT BU`, `DT CDD`, `DT ENGKEL`. AC-23.03.

### POST /master-data/vehicles

Request body (AC-23.02):

```json
{
  "plate_number": "B 9898 AKK",
  "vehicle_type": "external",
  "vehicle_category_id": "uuid",
  "supplier_id": "uuid",
  "length": 640,
  "width": 235,
  "height": 170,
  "volume": "25.56",
  "capacity": "12 ton"
}
```

For `vehicle_type = internal`, `supplier_id` must be null (AC-23.05).

Errors:

| Code                      | HTTP | Condition                                                        |
| ------------------------- | ---- | ---------------------------------------------------------------- |
| `DUPLICATE_VEHICLE_PLATE` | 409  | `plate_number` already exists. AC-23.06.                         |
| `INVALID_VEHICLE_TYPE`    | 400  | Invalid `vehicle_type`.                                          |
| `MISSING_SUPPLIER`        | 400  | `supplier_id` required when `vehicle_type = external`. AC-23.05. |

## Suppliers (UI label: `"Pemasok"`, AC-22.\*)

Path: `/master-data/suppliers`.

```json
{
  "id": "uuid",
  "code": "SUPP0001",
  "name": "BUKIT MUTIARA INDONESIA, PT",
  "category": "PERUSAHAAN",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

- `code` is auto-generated with format `SUPPXXXX` (AC-22.04).
- `name` is unique case-insensitive (AC-22.05).

Categories: `PERUSAHAAN` or `PERORANGAN`. AC-22.02.

### POST /master-data/suppliers

Request body (AC-22.02):

```json
{
  "name": "PT Tarabatuh Manunggal",
  "category": "PERUSAHAAN"
}
```

Errors:

| Code                      | HTTP | Condition                                           |
| ------------------------- | ---- | --------------------------------------------------- |
| `DUPLICATE_SUPPLIER_NAME` | 409  | `name` already exists (case-insensitive). AC-22.05. |

## Vehicle Categories (UI label: `"Kategori Kendaraan"`)

Path: `/master-data/vehicle-categories`.

```json
{
  "id": "uuid",
  "name": "DTT GENJO",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

Unique: `name` (case-insensitive).

Categories: `DTT GENJO`, `DTT GEARBOX`, `DTT BU`, `DT CDD`, `DT ENGKEL`.

## Drivers (UI label: `"Sopir"`, AC-24.\*)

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

- `code` is auto-generated with format `9XXX` (zero-padded auto-increment, AC-24.04).
- `name` is unique case-insensitive (AC-24.05).
- `id_card_number`, `driver_license_number`, `phone` are optional.
- Availability rules mirror vehicles (AC-06.02).

### POST /master-data/drivers

Request body (AC-24.02):

```json
{
  "name": "Yusuf",
  "id_card_number": "3201011234567890",
  "driver_license_number": "B-0011223344",
  "phone": "0812-0000-0000"
}
```

Errors:

| Code                    | HTTP | Condition                                           |
| ----------------------- | ---- | --------------------------------------------------- |
| `DUPLICATE_DRIVER_NAME` | 409  | `name` already exists (case-insensitive). AC-24.05. |

## Users (UI label: `"User"`, AC-17.\*)

Path: `/master-data/users`.

Read response (password_hash is never returned, AC-17.01):

```json
{
  "id": "uuid",
  "name": "Super Admin 1",
  "username": "Admin1",
  "role": "super_admin",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

### POST /master-data/users

Request body (AC-17.02):

```json
{
  "name": "Andi Hidayat",
  "username": "Andi12",
  "password": "Andi123!",
  "role": "fieldman_1"
}
```

Rules:

- `username` is unique (case-insensitive). AC-17.04.
- `password` is hashed via `Bun.password.hash(..., { algorithm: 'bcrypt', cost: 12 })`.
- Role values: `fieldman_1`, `fieldman_2`, `super_admin`. AC-17.02.
- DELETE is soft deactivation (`is_active = false`). AC-17.08. Audit log and task history remain intact. DELETE also triggers force-logout: every outstanding refresh token for the target user is blacklisted in Redis.

Errors:

| Code                 | HTTP | Condition                          |
| -------------------- | ---- | ---------------------------------- |
| `DUPLICATE_USERNAME` | 409  | `username` already used. AC-17.04. |

### POST /master-data/users/:id/force-logout

Invalidate every outstanding session for a user. Used by Super Admin when changing a user's role or when deactivating a user (per [../technical-specs/09-authentication.md §9.5](../technical-specs/09-authentication.md)).

- Access: `super_admin`
- Path param: `id` is the target user id.
- Request body: none.

Server behavior:

1. Look up the active refresh token `jti` values for the user (tracked in the auth module).
2. `SET auth:refresh:blacklist:<jti> 1 EX <remaining_seconds>` for each token in Redis.
3. Write an audit log entry (`action = force_logout`, `entity_type = user`).
4. The next request from any of these sessions returns `401 UNAUTHORIZED` and the UI redirects to login.

Response 200:

```json
{ "success": true, "data": { "user_id": "uuid", "invalidated_tokens": 1 } }
```

Errors:

| Code        | HTTP | Condition                   |
| ----------- | ---- | --------------------------- |
| `FORBIDDEN` | 403  | Caller is not `super_admin` |
| `NOT_FOUND` | 404  | User does not exist         |
