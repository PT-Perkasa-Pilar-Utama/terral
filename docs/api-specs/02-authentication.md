# 02. Authentication

## POST /auth/login

Log in with username and password. Returns a short-lived access token and sets `HttpOnly` access-token and refresh-token cookies.

- Access: Public
- Request body:

```json
{ "username": "Admin1", "password": "Admin123!" }
```

| Field      | Type   | Required |
| ---------- | ------ | -------- |
| `username` | string | Yes      |
| `password` | string | Yes      |

The `user.role` in the response is one of `fieldman_1`, `fieldman_2`, `super_admin`, `cashier` (UI label `"Kasir"`). Post-login landing is `/work-orders/ongoing` for the first three; a `cashier` lands on `"Pencairan Uang Jalan"` — one page combining the scan-voucher section and the `"Riwayat Pencairan"` section (AC-27.01). On mobile the scan section is the landing page and `"Riwayat Pencairan"` is a separate page (AC-27.02).

Response 200:

```json
{
  "success": true,
  "data": {
    "access_token": "eyJ...",
    "expires_in": 3600,
    "user": {
      "id": "uuid",
      "name": "Super Admin 1",
      "username": "Admin1",
      "role": "super_admin"
    }
  }
}
```

Response headers:

```
Set-Cookie: terral_access=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=3600; Path=/api/v1
Set-Cookie: terral_refresh=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=604800; Path=/api/v1/auth
```

Errors:

| Code               | HTTP | Condition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | Missing `username` or `password`. Message `"Field ini wajib diisi"` per offending field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `UNAUTHORIZED`     | 401  | Wrong username, wrong password, or inactive user. Same body in all three cases to prevent enumeration. Message: `"Username atau Password Anda Salah"` (AC-15.03).                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `RATE_LIMITED`     | 429  | More than `RATE_LIMIT_LOGIN_IP_PER_15M` (default 10) failed attempts from one client IP in 15 minutes, or more than `RATE_LIMIT_LOGIN_USERNAME_PER_15M` (default 5) failed attempts against one username in 15 minutes, whichever trips first. Only failed attempts count; a successful login refunds both counters. The IP check runs before the body is parsed. Message: `"Terlalu banyak percobaan login dari jaringan ini. Coba lagi nanti."` (IP bucket) or `"Terlalu banyak percobaan login untuk akun ini. Coba lagi nanti."` (username bucket). Carries `Retry-After`, `X-RateLimit-Limit` and `X-RateLimit-Remaining`. |

## POST /auth/refresh

Exchange a valid refresh-token cookie for a fresh access token and access-token cookie.

- Access: Public (requires the `terral_refresh` cookie)
- Request body: none

Response 200:

```json
{
  "success": true,
  "data": {
    "access_token": "eyJ...",
    "expires_in": 3600,
    "user": {
      "id": "uuid",
      "name": "Super Admin 1",
      "username": "Admin1",
      "role": "super_admin"
    }
  }
}
```

Response header:

```
Set-Cookie: terral_access=<token>; HttpOnly; Secure; SameSite=Strict; Max-Age=3600; Path=/api/v1
```

Errors:

| Code              | HTTP | Condition                                                                                                     |
| ----------------- | ---- | ------------------------------------------------------------------------------------------------------------- |
| `UNAUTHORIZED`    | 401  | Cookie absent, expired, malformed, or blacklisted (force-logout / user-deleted / password-change)             |
| `SESSION_REVOKED` | 401  | Session revoked because user logged in from another device/browser (single-session kick per AC-15 / BE-CR-26) |

## POST /auth/logout

Blacklist the current refresh token and clear the access-token and refresh-token cookies.

- Access: Authenticated (any role)
- Request body: none

Response 200:

```json
{ "success": true, "data": { "message": "Berhasil keluar dari sistem" } }
```

Response headers:

```
Set-Cookie: terral_access=; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=/api/v1
Set-Cookie: terral_refresh=; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Path=/api/v1/auth
```

The access token is stateless and short-lived. Logout clears the browser access-token cookie, but any copied bearer token remains valid until its TTL expires. The UI must also clear every `terral:draft:*` key from `localStorage` for the logging-out user.
