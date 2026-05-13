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
  "code": "PBI",
  "name": "PT Pembangunan Berkah Indonesia",
  "address": "Jl. Sudirman No. 1, Jakarta",
  "contact": "Bapak Budi 0812-9000-0001",
  "is_active": true,
  "created_at": "2026-01-05T08:00:00+07:00",
  "updated_at": "2026-01-05T08:00:00+07:00"
}
```

Unique: `code`.

## Materials (UI label: `"Material"`)

Path: `/master-data/materials`.

```json
{
  "id": "uuid",
  "code": "SCR-B",
  "name": "Screening Item B",
  "default_unit": "ton",
  "is_active": true
}
```

`default_unit` is `ton` or `m3`.

## Locations (UI label: `"Lokasi"`)

Path: `/master-data/locations`.

```json
{
  "id": "uuid",
  "code": "CIAN",
  "name": "Cianjur",
  "type": "bidirectional",
  "is_active": true
}
```

`type` values: `origin`, `destination`, `bidirectional`. The `"Create SPK"` form filters autocomplete accordingly (`origin_location` accepts `origin` + `bidirectional`; `destination_location` accepts `destination` + `bidirectional`).

### GET /master-data/locations query parameters

In addition to the generic params, locations accepts:

| Param  | Type   | Description                                                                                                                                                                                                                     |
| ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type` | string | `origin`, `destination`, or `bidirectional`. Use `origin,bidirectional` (comma-separated) to populate the `"Lokasi Asal"` autocomplete; `destination,bidirectional` for `"Lokasi Tujuan"` (AC-02.04). Omit to return all types. |

## Travel Allowance Rates (UI label: `"Uang Jalan"`)

Path: `/master-data/travel-allowance-rates`.

```json
{
  "id": "uuid",
  "origin_location": { "id": "uuid", "code": "CIAN", "name": "Cianjur" },
  "destination_location": { "id": "uuid", "code": "CIAW", "name": "Ciawi" },
  "amount": 500000,
  "currency": "IDR",
  "is_active": true
}
```

Unique: `(origin_location_id, destination_location_id)` where `is_active = true`.

### GET /master-data/travel-allowance-rates/lookup

Query: `?origin_location_id=<uuid>&destination_location_id=<uuid>`.

Response 200:

```json
{ "success": true, "data": { "amount": 500000, "currency": "IDR" } }
```

Errors:

| Code                               | HTTP | Condition                        |
| ---------------------------------- | ---- | -------------------------------- |
| `TRAVEL_ALLOWANCE_MAPPING_MISSING` | 422  | No active row for the given pair |

## Vehicles (UI label: `"Kendaraan"`)

Path: `/master-data/vehicles`.

```json
{
  "id": "uuid",
  "plate_number": "B 9898 AKK",
  "vehicle_type": "internal",
  "capacity": "12 ton",
  "is_active": true
}
```

Unique: `plate_number`. Autocomplete filters out vehicles attached to an `ongoing` work order (AC-06.03 reverses the filter when the SPK moves to `ready_to_process`).

## Drivers (UI label: `"Sopir"`)

Path: `/master-data/drivers`.

```json
{
  "id": "uuid",
  "name": "Yusuf",
  "id_card_number": "3201011234567890",
  "driver_license_number": "B-0011223344",
  "phone": "0812-0000-0000",
  "is_active": true
}
```

Availability rules mirror vehicles (AC-06.02).

## Users (UI label: `"User"`)

Path: `/master-data/users`.

Read response (password_hash is never returned):

```json
{
  "id": "uuid",
  "name": "Super Admin 1",
  "username": "Admin1",
  "role": "super_admin",
  "is_active": true
}
```

Create body:

```json
{
  "name": "Super Admin 1",
  "username": "Admin1",
  "password": "Admin123!",
  "role": "super_admin"
}
```

Rules:

- `username` is unique.
- `password` is hashed via `Bun.password.hash(..., { algorithm: 'bcrypt', cost: 12 })`.
- Role values: `fieldman_1`, `fieldman_2`, `super_admin`.
- DELETE is soft deactivation (`is_active = false`). Audit log and task history remain intact. DELETE also triggers force-logout: every outstanding refresh token for the target user is blacklisted in Redis.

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
