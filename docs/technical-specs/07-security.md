# 7. Security

## 7.1 Threat Model Summary

Terral is an internal-only logistics application deployed on private hosts behind company Nginx. Phase 1 addresses these threats:

| Threat                             | Control                                                                                                                                      |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Stolen or leaked credentials       | bcrypt password hashing, rate-limited login, refresh-token rotation on logout                                                                |
| JWT tampering                      | RS256 signing via `jose`; public key verified on every request                                                                               |
| Session hijacking                  | TLS on every environment (self-signed in dev / test, corporate CA in prod)                                                                   |
| CSRF on mutations                  | Access and refresh cookies are `HttpOnly; SameSite=Strict`; UI and API share one origin. Non-browser clients may use `Authorization` bearer. |
| SQL injection                      | Drizzle parameterized queries only; no raw SQL in handler or service                                                                         |
| File upload abuse                  | Server-side MIME sniff, size limit, content-addressed key in S3                                                                              |
| Voucher replay or forgery          | QR token is HMAC-signed with a per-voucher nonce. Invalidated tokens fail redemption.                                                        |
| Role escalation                    | RBAC middleware on every route; role read from the verified JWT                                                                              |
| Mass scraping of master data       | Per-user rate limit; minimum page size; max page size                                                                                        |
| Draft tampering via local storage  | Server is the source of truth. Drafts are hints. See [7.9](#79-localstorage-draft-policy).                                                   |
| Data exfiltration via audit export | Super Admin only. The export itself writes an audit log entry.                                                                               |

Out of scope for Phase 1: account lockout after N failed attempts, 2FA, SSO, IP allowlisting. These are candidates for Phase 2.

## 7.2 Authentication

Details in [09-authentication.md](09-authentication.md). Summary:

- `POST /api/v1/auth/login` accepts `{ username, password }`. The UI labels are `"Username"` and `"Password"`.
- Access token lifetime: 60 minutes. Refresh token lifetime: 7 days.
- Access token cookie: `terral_access; HttpOnly; Secure; SameSite=Strict; Path=/api/v1`.
- Refresh token cookie: `terral_refresh; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth`.
- Logout blacklists the refresh token's `jti` in Redis (TTL equal to remaining token life) and clears both auth cookies.
- Wrong username, wrong password, and inactive user all return the same body: `{ code: "UNAUTHORIZED", message: "Username atau Password Anda Salah" }` (AC-15.03). Never disclose which of the three failed.

## 7.3 Authorization (RBAC)

- Roles: `fieldman_1`, `fieldman_2`, `super_admin`.
- `middleware/rbac.ts` is applied per route handler. A handler without it fails CI.
- Phase 1 does not use object-scoped or field-scoped permissions beyond the Edit-SPK matrix enforced at the service layer. See [06-data-model.md §6.5](06-data-model.md).
- Reporting routes (`modules/reporting/`) are `super_admin`-only, read-only, and have no write path. The `"Export Report"` XLSX reuses the Audit module's writer; the download is served inline and is not persisted to S3. Every export writes an audit entry (`module = reporting`, `action = report_export`, with report type + filters) so data egress is traced; viewing a report is not logged.

## 7.4 Input Validation

- Every route handler calls `<schema>.safeParse(await req.json())` before touching the service. Failure returns `400 VALIDATION_ERROR`.
- Query params and path params have their own Zod schemas (`z.coerce.number()`, `z.string().uuid()`).
- Multipart uploads are validated in the upload endpoint's `src/modules/storage/upload/upload.schema.ts` for `size`, `mimetype`, and `category`.

## 7.5 Rate Limiting

| Endpoint group                                              | Limit             | Key                              |
| ----------------------------------------------------------- | ----------------- | -------------------------------- |
| `GET /master-data/*` (autocomplete and list reads)          | 300 per minute    | Verified user id, else client IP |
| Every other `/api/v1` request except `GET /api/v1/health`   | 120 per minute    | Verified user id, else client IP |
| `POST /auth/login`, failed attempts only (additional limit) | 30 per 15 minutes | Client IP                        |
| `POST /auth/login`, failed attempts only (additional limit) | 5 per 15 minutes  | Username                         |
| `POST /audit/export` (additional limit)                     | 5 per minute      | Verified user id                 |
| `GET /reporting/:report/export` (additional limit)          | 5 per minute      | Verified user id                 |

- The global limit is enforced in `src/proxy.ts`. A token counts as a verified user once it verifies: a valid access token first, and when that is missing or expired (notably `POST /auth/refresh`), a valid refresh token instead, so a session mid-refresh still keys by user id rather than falling back to the shared client IP bucket. An unverified `sub` from either token is ignored.
- Login has two independent failure budgets: one per client IP (`RATE_LIMIT_LOGIN_IP_PER_15M`, default 30) and one per username (`RATE_LIMIT_LOGIN_USERNAME_PER_15M`, default 5), either of which can reject the request. Only failed attempts (wrong credentials, or a malformed request past the IP check) count; a successful login refunds both counters, so a correct password never costs quota, and multiple coworkers behind one shared office IP do not compete for the same budget. The per-username budget also catches repeated guesses against one account even if the attacker spreads requests across many IPs.
- Counters are fixed windows in Redis. Every checked request runs `INCR`, and the first request of a window runs `EXPIRE`; a refunded (successful or malformed) login request runs `DECR` instead. Keys are `rate-limit:login:ip:<ip>`, `rate-limit:login:username:<username>`, `rate-limit:audit-export:<user id>`, `rate-limit:api:user:<id>` or `rate-limit:api:ip:<ip>`, and `rate-limit:api:autocomplete:user:<id>` or `rate-limit:api:autocomplete:ip:<ip>` for master-data reads.
- The client IP is the first `X-Forwarded-For` hop (`ipFromRequest`). Nginx currently appends to this header rather than overwriting it, so a client can still supply a spoofed first hop and dodge both the login and global limiter by bucket. Closing this (overwrite the header, bind the app port to loopback) is tracked as a separate infra follow-up, not part of this change.
- Exceeding a limit returns `429 RATE_LIMITED` with `Retry-After`, the seconds until the window resets. While Redis is reachable, every `/api/v1` response except health carries `X-RateLimit-Limit` and `X-RateLimit-Remaining`. When the route itself answers, login and audit export send their own quota headers instead.
- Redis errors fail open. The request goes through with no quota headers, and the failure is logged at warn level.
- The shared Redis client (`src/lib/redis.ts`) does not queue commands while disconnected. A command waits at most `REDIS_CONNECT_WAIT_MS` (2 s) for a connection. During an outage only the first request of each connect attempt waits; concurrent requests fail at once. The client reconnects on the next command once Redis is back.

## 7.6 File Upload Security

- Accepted MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`.
- Max size: 10 MB (configurable via `MAX_ATTACHMENT_SIZE_MB`).
- `original_name` is stored for display only. The stored object key is content-addressed: `<env_prefix>/work-orders/<work_order_number>/<category>_v<version>.<ext>`.
- MIME is re-sniffed server-side. Mismatch rejects with `415 UNSUPPORTED_TYPE`.
- Filenames with null bytes or dangerous extensions are rejected.

## 7.7 Transport Security

- Every environment runs behind Nginx with TLS. Dev and Test use self-signed certs; Prod uses a corporate-issued cert.
- HSTS (`Strict-Transport-Security: max-age=31536000; includeSubDomains`) in Prod.
- `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` across all environments.

## 7.8 Secret Management

- Secrets live in per-machine `.env` files, `chmod 600`, owned by the deployment user.
- Tracked secrets: `DATABASE_URL`, `REDIS_URL`, `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `QR_HMAC_SECRET`, `HEALTH_ACCESS_KEY`, `DOCS_ACCESS_KEY`.
- Never commit `.env` files. `.env.example` documents every variable; see [11-environment-configuration.md](11-environment-configuration.md).
- JWT rotation: regenerate via `scripts/generate-jwt-keys.ts`, update the `.env`, restart the container. Old access tokens become invalid immediately.

## 7.9 localStorage Draft Policy

The `"Simpan"` button writes a draft to `localStorage` (see [05-module-definitions.md §5.8](05-module-definitions.md)). Rules:

- Draft keys are namespaced per user: `terral:draft:<feature>:<entity_id>:<user_id>`.
- Drafts are hints. The server never trusts the draft content. Validation on `"Kirim"` runs as if the client freshly typed everything.
- On logout, the UI deletes every key under the `terral:draft:*` prefix for the outgoing user.
- The UI never writes sensitive values (e.g. cleartext passwords, tokens) to local storage.
- `localStorage` quotas are modest (5 to 10 MB depending on browser). The `"Create SPK"` draft is a flat JSON object of primitive fields (under 2 KB). Attachments are never written to local storage.

## 7.10 Audit Log Integrity

- `audit_logs` is append-only. The DB role used by the app has `INSERT, SELECT` but not `UPDATE` or `DELETE`.
- Every privileged action (login, logout, reprint voucher, redeem voucher, add additional allowance, audit export) writes an entry.
- Entries capture only the changed fields plus `id` in `before_state` / `after_state`.

## 7.11 Dependency and Supply-Chain Controls

- Every dependency is pinned to an exact version. Dependabot PRs are reviewed by the Tech Lead.
- Before merging a dependency upgrade, the Tech Lead verifies the package name against typosquatting and reads the changelog for security notes.
- The Docker base image is pinned by digest, not tag. Deploy workflow fails if the digest cannot be resolved.

## 7.12 Known Residual Risks

- Self-signed TLS in Dev and Test. Operators must accept the cert warning in browsers. Production runs with a corporate-issued cert.
- No account lockout. Rate limit slows brute force but does not stop it. Phase 2 candidate.
- Single shared S3 bucket. If a machine's IAM key leaks, all three env prefixes are exposed. Phase 2 plan: per-env IAM users with prefix-scoped policies.
