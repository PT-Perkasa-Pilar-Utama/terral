# 9. Authentication and Authorization

## 9.1 Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client (Browser)
    participant NG as Nginx
    participant API as Next.js /api/v1
    participant DB as PostgreSQL
    participant R as Redis

    C->>NG: POST /api/v1/auth/login {username, password}
    NG->>API: proxy
    API->>DB: SELECT users WHERE username
    DB-->>API: user row with password_hash
    API->>API: Bun.password.verify
    API->>API: jose.SignJWT (access, RS256)
    API->>API: jose.SignJWT (refresh, RS256)
    API->>R: SET auth refresh jti (optional tracking)
    API-->>C: 200 body access_token and Set-Cookie terral_access + terral_refresh

    Note over C,API: Subsequent authenticated browser requests

    C->>API: GET /work-orders with terral_access cookie
    API->>API: jose.jwtVerify and RBAC
    API-->>C: 200 OR 403

    Note over C,API: Silent refresh

    C->>API: POST /auth/refresh (cookie sent automatically)
    API->>R: GET blacklist jti
    R-->>API: not found
    API-->>C: 200 new access_token and Set-Cookie terral_access

    Note over C,API: Logout

    C->>API: POST /auth/logout with terral_access cookie
    API->>R: SET blacklist jti with TTL
    API-->>C: 200 and Set-Cookie terral_access + terral_refresh cleared
```

The diagram avoids embedded header examples because Mermaid's sequenceDiagram parser chokes on literal `;` and `=` inside a Note. Header exemplars live in the prose below.

## 9.2 Token Strategy

| Token               | Lifetime   | Storage                                                                        | Claims                                                                               |
| ------------------- | ---------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| Access token (JWT)  | 60 minutes | `HttpOnly; Secure; SameSite=Strict; Path=/api/v1` cookie `terral_access`       | `sub` (user id), `role`, `jti`, `iat`, `exp`, `iss = "terral"`, `aud = "terral-web"` |
| Refresh token (JWT) | 7 days     | `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` cookie `terral_refresh` | `sub`, `jti`, `iat`, `exp`, `iss`, `aud = "terral-refresh"`                          |

Both tokens are RS256-signed. The private key lives only on the app machine (`JWT_PRIVATE_KEY`); the public key ships with the container (`JWT_PUBLIC_KEY`). Pair generation: `bun run scripts/generate-jwt-keys.ts`.

## 9.3 Login Endpoint

- Path: `POST /api/v1/auth/login`
- Body: `{ username: string, password: string }`
- On success: `200` with `{ access_token, expires_in: 3600, user: { id, name, username, role } }` and `Set-Cookie` headers setting `terral_access` and `terral_refresh`.
- On any failure (wrong username, wrong password, inactive user): `401 UNAUTHORIZED` with message `"Username atau Password Anda Salah"` (AC-15.03).
- On input validation failure: `400 VALIDATION_ERROR` with message `"Field ini wajib diisi"` per field.

## 9.4 Role-Based Access Control

Roles are claims in the access token. Every route handler applies `withRbac`:

```typescript
export const GET = withRbac(["super_admin"], getAuditLogsHandler);
export const POST = withRbac(["fieldman_1", "super_admin"], createWorkOrderHandler);
```

`withRbac` reads the access token from `Authorization: Bearer <token>` or the `terral_access` cookie, verifies signature and expiry via `jose`, attaches the user to the handler scope, and rejects with `401 UNAUTHORIZED` or `403 FORBIDDEN` before the handler body runs.

## 9.5 Session Invalidation

- Logout blacklists the refresh token's `jti` in Redis with TTL equal to the remaining token lifetime and clears both auth cookies.
- When a Super Admin deactivates a user or changes the user's role, a `Force Logout` action on the Users page blacklists every outstanding refresh token for that user. Access tokens cannot be revoked server-side if copied out as bearer tokens; the worst-case stale-permission window is the access token TTL (60 minutes).

## 9.6 Post-Login Landing Page

Fieldman 1, Fieldman 2, and Super Admin land on `/work-orders/ongoing` after a successful login (AC-15.01). The `cashier` role lands on `"Pencairan Uang Jalan"` instead (AC-27.01).
