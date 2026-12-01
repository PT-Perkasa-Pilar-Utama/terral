# 01. Conventions

## Base URL

```
/api/v1
```

## Content Type

Requests and responses use `application/json` unless noted. File uploads use `multipart/form-data`. File downloads are binary streams.

## Authentication

Browser clients authenticate protected API calls with an `HttpOnly` access-token cookie:

```
Cookie: terral_access=<access_token>
```

Non-browser clients may also send the access token explicitly:

```
Authorization: Bearer <access_token>
```

Access tokens expire after 60 minutes. Obtain a new one via `POST /auth/refresh`. The access token travels in an `HttpOnly` cookie named `terral_access` with `Path=/api/v1`. The refresh token travels in an `HttpOnly` cookie named `terral_refresh` with `Path=/api/v1/auth`.

## Response Envelope

Success (single resource):

```json
{
  "success": true,
  "data": { "id": "uuid" }
}
```

Success (collection):

```json
{
  "success": true,
  "data": [{ "id": "uuid" }],
  "meta": { "page": 1, "limit": 20, "total": 84 }
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "No. Surat Jalan wajib diisi",
    "details": [{ "field": "delivery_note_number", "message": "Required" }]
  }
}
```

`details` is present only for `VALIDATION_ERROR`. `code` is English. `message` is Bahasa Indonesia so the UI can show it directly.

## Pagination

| Param   | Type           | Default      | Description                |
| ------- | -------------- | ------------ | -------------------------- |
| `page`  | integer        | `1`          | Page number, 1-indexed     |
| `limit` | integer        | `20`         | Items per page (max `100`) |
| `sort`  | string         | `created_at` | Sort field                 |
| `order` | `asc` / `desc` | `desc`       | Sort direction             |

## Common Work-Order Filters

| Param             | Type   | Description                                                                                             |
| ----------------- | ------ | ------------------------------------------------------------------------------------------------------- |
| `status`          | string | `ongoing`, `ready_to_process`, `done`                                                                   |
| `q`               | string | Partial match on `work_order_number`, `display_number`, `delivery_note_number`, `delivery_order_number` |
| `customer_id`     | uuid   | Filter by customer                                                                                      |
| `order_date_from` | date   | Order date lower bound (`YYYY-MM-DD`)                                                                   |
| `order_date_to`   | date   | Order date upper bound (`YYYY-MM-DD`)                                                                   |

## HTTP Status Codes

| Code | Meaning                      |
| ---- | ---------------------------- |
| 200  | OK                           |
| 201  | Created                      |
| 204  | No Content                   |
| 400  | Validation error             |
| 401  | Unauthorized                 |
| 403  | Forbidden                    |
| 404  | Not Found                    |
| 409  | Conflict                     |
| 422  | Unprocessable Entity         |
| 429  | Too Many Requests            |
| 503  | Service Unavailable (health) |

## Standard Error Codes

| Code                               | HTTP | Description                                                                                                                                                                                                                       |
| ---------------------------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR`                 | 400  | Request body failed Zod validation                                                                                                                                                                                                |
| `UNAUTHORIZED`                     | 401  | Missing or invalid JWT                                                                                                                                                                                                            |
| `SESSION_REVOKED`                  | 401  | Session revoked because user logged in from another device/browser                                                                                                                                                                |
| `FORBIDDEN`                        | 403  | Role does not have permission for this action, or a field is out of edit scope                                                                                                                                                    |
| `NOT_FOUND`                        | 404  | Resource does not exist                                                                                                                                                                                                           |
| `INVALID_TRANSITION`               | 422  | Status transition not allowed                                                                                                                                                                                                     |
| `DUPLICATE_DELIVERY_NOTE_NUMBER`   | 409  | `delivery_note_number` already used                                                                                                                                                                                               |
| `DUPLICATE_DELIVERY_ORDER_NUMBER`  | 409  | `delivery_order_number` already used                                                                                                                                                                                              |
| `DUPLICATE_ENTRY`                  | 409  | Generic unique constraint violation; used for master-data rows and for the combined `delivery_note_number` + `delivery_order_number` duplicate case (AC-01.21)                                                                    |
| `TRAVEL_ALLOWANCE_MAPPING_MISSING` | 422  | No `travel_allowance_rates` row for the given `(origin_location_id, destination_location_id)` pair                                                                                                                                |
| `QR_INVALIDATED`                   | 409  | QR token superseded when QR-relevant fields changed (Nominal UJ, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan). Used by `POST /documents/vouchers/:id/redeem`. Note: simple reprint does NOT invalidate QR (AC-26.02). |
| `ALREADY_REDEEMED`                 | 409  | Voucher already redeemed (used by `POST /documents/vouchers/:id/redeem`)                                                                                                                                                          |
| `VOUCHER_NOT_REDEEMABLE`           | 409  | Voucher status is not `active`; raised by reprint endpoints when the row is `invalidated` or `redeemed`. Note: simple reprint only increments `reprint_count` (AC-26.02).                                                         |
| `PRIMARY_VOUCHER_NOT_REDEEMED`     | 409  | Adding `"Uang Jalan Tambahan"` requires the primary voucher to be `redeemed` (AC-05.01)                                                                                                                                           |
| `ADDITIONAL_VOUCHER_EXISTS`        | 409  | A non-invalidated additional voucher already exists; use reprint instead                                                                                                                                                          |
| `ATTACHMENT_CATEGORY_MISSING`      | 422  | A mandatory attachment category is missing on final `"Kirim"`                                                                                                                                                                     |
| `UNSUPPORTED_TYPE`                 | 415  | Upload MIME type rejected                                                                                                                                                                                                         |
| `FILE_TOO_LARGE`                   | 413  | Upload exceeds `MAX_ATTACHMENT_SIZE_MB`                                                                                                                                                                                           |
| `RATE_LIMITED`                     | 429  | Too many requests                                                                                                                                                                                                                 |
| `INTERNAL_ERROR`                   | 500  | Unexpected server error                                                                                                                                                                                                           |

User-facing messages are Bahasa Indonesia. Examples:

- `"Data tidak valid"`
- `"Username atau Password Anda Salah"`
- `"No. Surat Jalan sudah terpakai"`
- `"No. DO sudah terpakai"`
- `"No. Surat Jalan dan No. DO sudah terpakai"`
- `"Voucher sudah dicairkan"`

## Rate Limiting

Every `/api/v1` request is counted in a fixed window. `GET /api/v1/health` is exempt. The rules are in `docs/technical-specs/07-security.md` §7.5.

| Scope                                                                               | Limit                      | Key                              |
| ----------------------------------------------------------------------------------- | -------------------------- | -------------------------------- |
| Every `/api/v1` request except `GET /api/v1/health` and `GET /api/v1/master-data/*` | 120 requests per minute    | Verified user id, else client IP |
| `GET /api/v1/master-data/*`                                                         | 300 requests per minute    | Verified user id, else client IP |
| `POST /api/v1/auth/login`, failed attempts only (on top of the 120 row)             | 30 failures per 15 minutes | Client IP                        |
| `POST /api/v1/auth/login`, failed attempts only (on top of the 120 row)             | 5 failures per 15 minutes  | Username                         |
| `POST /api/v1/audit/export` (on top of the 120 row)                                 | 5 requests per minute      | Verified user id                 |
| `GET /api/v1/reporting/:report/export` (on top of the 120 row)                      | 5 requests per minute      | Verified user id                 |

A limited request returns `429` with `RATE_LIMITED`. The message is `"Terlalu banyak permintaan. Coba lagi nanti."` unless the route sets its own: `"Terlalu banyak percobaan login dari jaringan ini. Coba lagi nanti."` or `"Terlalu banyak percobaan login untuk akun ini. Coba lagi nanti."` for login, and `"Ekspor terlalu sering. Maksimal 5 kali per menit."` for export.

While Redis is reachable, responses carry these headers:

| Header                  | Meaning                                                  |
| ----------------------- | -------------------------------------------------------- |
| `X-RateLimit-Limit`     | Requests allowed per window for the bucket that applies. |
| `X-RateLimit-Remaining` | Requests left in the current window. `0` on a 429.       |
| `Retry-After`           | On a 429 only. Seconds until the window resets.          |

When the route itself answers, login and audit export send their own quota headers instead of the global ones. If Redis is unavailable, requests are not limited and carry no quota headers.

## Role Reference

| Role code     | UI label        | Access level                                                            |
| ------------- | --------------- | ----------------------------------------------------------------------- |
| `fieldman_1`  | `"Fieldman 1"`  | `"Create SPK"`, print, reprint, edit Ongoing within field scope         |
| `fieldman_2`  | `"Fieldman 2"`  | `"Selesai"`, `"Proses SPK"`, edit Section II and III                    |
| `super_admin` | `"Super Admin"` | Full edit, `"Uang Jalan Tambahan"`, Audit Trail, Master Data, Reporting |

Post-login landing page for all roles: `/work-orders/ongoing`.
