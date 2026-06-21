# Troubleshooting Guide

## Terral: Logistic Mine App

**Version:** 1.1.0  
**Date:** 2026-05-13  
**Author:** Tech Lead  
**Status:** Living Document

---

## 1. How to Use This Guide

Each entry: Symptom, Likely cause, Steps to diagnose, Resolution. Always check logs before changing anything.

## 2. Diagnostic Tools

### 2.1 Container Logs

```bash
docker compose logs app -f
docker compose logs app --tail 200
docker compose logs db -f
docker compose logs redis -f
sudo tail -100 /var/log/nginx/access.log
sudo tail -100 /var/log/nginx/error.log
```

### 2.2 Health

```bash
curl -sf https://<env-host>/api/v1/health | jq .
curl -sf https://<env-host>/api/v1/health/db | jq .
curl -sf https://<env-host>/api/v1/health/redis | jq .
curl -sf https://<env-host>/api/v1/health/s3 | jq .
curl -sf https://<env-host>/api/v1/health/services | jq .
```

### 2.3 Database

```bash
docker compose exec db psql -U terral_user -d terral_prod
# or one-off:
docker compose exec db psql -U terral_user -d terral_prod -c "SELECT count(*) FROM work_orders;"
```

### 2.4 Redis

```bash
docker compose exec redis redis-cli -a "$REDIS_PASSWORD"
# KEYS spk:counter:*
# GET spk:counter:260110
```

## 3. Authentication Issues

### 3.1 Login Returns 401 With Correct Credentials

Likely cause: password hash mismatch or `is_active = false`.

Diagnose:

```sql
SELECT id, username, is_active, role FROM users WHERE username = 'Admin1';
```

Resolution:

- Inactive row: `UPDATE users SET is_active = true WHERE username = 'Admin1';`.
- Missing row: `docker compose exec app bun dist/db/seed-prod.js`.
- Hash mismatch: regenerate:

```bash
docker compose exec app bun --print 'await Bun.password.hash("Admin123!", { algorithm: "bcrypt", cost: 12 })'
# Update the row with the new hash.
```

### 3.2 Access Token Expired Mid-Session

Expected at 60 minutes. DevTools Network tab should show a silent `/auth/refresh`.

Diagnose: if refresh returns 401, the refresh token has expired (7 days) or been blacklisted on logout. Otherwise check `JWT_PUBLIC_KEY` / `JWT_PRIVATE_KEY` pairing on the app machine.

### 3.3 User Sees Wrong Permissions After Role Change

JWT is stateless. The old token still carries the old role. Ask the user to log out and log back in. Or click `Force Logout` on the user management UI (blacklists the refresh token).

## 4. API Errors

### 4.1 500 Internal Server Error

Diagnose: `docker compose logs app --tail 200`. Find the stack trace.

Common causes:

| Cause                         | Resolution                                              |
| ----------------------------- | ------------------------------------------------------- |
| Unhandled promise rejection   | Add `.catch(logError)` to the offending async call      |
| Null reference after DB query | Add a `NotFoundError` guard                             |
| Database connection refused   | See §5.1                                                |
| Missing env variable          | `Invalid environment variables` in the log. Fix `.env`. |

### 4.2 Duplicate Delivery Note or DO Error

Uniqueness checks are intentional (AC-01.19 to AC-01.21).

Diagnose:

```sql
SELECT id, work_order_number, status, delivery_note_number, delivery_order_number
FROM work_orders
WHERE delivery_note_number = '2600017';
```

Resolution: ask Fieldman 1 to use a different number, or verify the existing work order.

### 4.3 429 Too Many Requests

Usually autocomplete fires too fast. Confirm the debounce (300 ms) is applied in the `"Create SPK"` presenter.

### 4.4 403 FORBIDDEN on `"Edit SPK"`

Expected when role + status combination does not grant edit access. See [technical-specs/06-data-model.md §6.5](technical-specs/06-data-model.md). For example: Fieldman 1 cannot edit `"Jenis Order"` (AC-10.02). If needed, Super Admin performs the edit.

## 5. Database Issues

### 5.1 App Cannot Connect to Database

```bash
docker compose ps
docker compose logs db --tail 50
docker compose exec db pg_isready -U terral_user -d terral_prod
nc -zv <db-host> 5432
```

| Cause                                 | Resolution                                           |
| ------------------------------------- | ---------------------------------------------------- |
| DB container not healthy yet          | Wait. Container shows `unhealthy` until pg is ready. |
| `DATABASE_URL` wrong host or password | Check app `.env`.                                    |
| Nginx on DB machine blocks the app IP | Check `allow` directive in the stream block.         |
| Firewall between VMs                  | Ensure 5432 open between app and db.                 |

### 5.2 Migration Fails

Diagnose: read the full output. The failing migration file is named.

| Cause                                      | Resolution                                                   |
| ------------------------------------------ | ------------------------------------------------------------ |
| Adding `NOT NULL` to a populated column    | Add a `DEFAULT` or run a backfill migration first            |
| Malformed SQL                              | Fix, regenerate, re-run                                      |
| Two PRs generated the same sequence number | Migration Serialization protocol (CODING_STANDARD.md §5.2.1) |
| DB disk full                               | `df -h`; clean up or extend the volume                       |

### 5.3 Migration Completes But Required Tables Are Missing

Symptom:

```text
Database migration verification failed because required database tables are missing: users, customers, materials, locations, vehicles, drivers, travel_allowance_rates.
```

Likely cause: Drizzle migration history says `0000_initial` already ran, but the actual application tables were dropped. This happens when `public` is dropped or damaged while `drizzle.__drizzle_migrations` remains.

Diagnose:

```bash
docker compose exec db psql -U terral_user -d terral_dev \
  -c "SELECT * FROM drizzle.__drizzle_migrations ORDER BY created_at;"

docker compose exec db psql -U terral_user -d terral_dev \
  -c "SELECT schemaname, tablename FROM pg_tables WHERE schemaname IN ('public', 'drizzle') ORDER BY schemaname, tablename;"
```

Resolution for disposable Dev/Test data:

```bash
DB_NAME=terral_dev

docker compose exec -T db psql -U terral_user -d "$DB_NAME" <<'SQL'
DROP SCHEMA IF EXISTS public CASCADE;
DROP SCHEMA IF EXISTS drizzle CASCADE;
CREATE SCHEMA public;
SQL

docker compose exec app bun dist/db/migrate.js
docker compose exec app bun dist/db/seed-dev.js
```

Do not run this on Prod without Tech Lead approval and an off-host backup. For production, restore from backup or follow [DEPLOYMENT_PLAN.md §4.3.2](DEPLOYMENT_PLAN.md).

### 5.4 Audit Log Missing

```sql
SELECT id, module, action, entity_type, entity_id, created_at
FROM audit_logs
WHERE entity_id = '<work-order-uuid>' ORDER BY created_at DESC LIMIT 20;
```

| Cause                                           | Resolution                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------------ |
| Service did not call `auditService.log(tx,...)` | Bug. Open a ticket. Every mutation must emit an audit entry in the same transaction. |
| Transaction rolled back                         | Correct behavior. The parent write also rolled back; nothing happened.               |
| Filter excluded it                              | Clear filters on the Audit Trail page.                                               |

## 6. Redis Issues

### 6.1 Redis Unreachable

```bash
redis-cli -h <db-host> -p 6379 -a "$REDIS_PASSWORD" PING
```

Fix: `docker compose restart redis` on the DB machine. If AOF is corrupted, recreate the volume.

### 6.2 Counter Skipping Numbers

Expected. A transaction that fails after `INCR` is not compensated; gaps are acceptable. If gaps are frequent, investigate the upstream transaction failure.

## 7. File Upload and S3 Issues

### 7.1 413 Request Entity Too Large

Limit is 10 MB. Either ask the user to compress, or raise `MAX_ATTACHMENT_SIZE_MB` and update Nginx `client_max_body_size`.

### 7.2 415 Unsupported Type

Only PDF, JPEG, PNG, WebP in Phase 1. Convert the file or change the whitelist in `src/modules/storage/storage.service.ts`.

### 7.3 Presigned URL Expired

Presigned URLs last 5 minutes. Reload the SPK detail page; the UI requests fresh URLs.

### 7.4 S3 Unreachable

```bash
curl -I https://terral-shared.s3.ap-southeast-1.amazonaws.com
```

Fix network egress or rotate IAM keys.

## 8. Work Order Number Generation

### 8.1 Two Work Orders With the Same Number

Must not happen. Unique index `ux_work_orders_number` guards against it.

```sql
SELECT work_order_number, count(*) FROM work_orders GROUP BY work_order_number HAVING count(*) > 1;
SELECT indexname FROM pg_indexes WHERE tablename = 'work_orders';
```

If the index is missing, recreate it and file a bug for the lost migration.

### 8.2 Counter Does Not Reset at Midnight

Likely cause: container timezone is UTC but the code did not convert. The counter key and the `YYMMDD` prefix must both be computed in `Asia/Jakarta`.

```bash
docker compose exec app date
```

If not WIB, file a bug to fix the counter code.

## 9. Voucher and QR Issues

### 9.1 `"QR Invalid"` After Reprint

Expected behavior per AC-26.02: simple reprint does NOT invalidate the QR token. The QR is only refreshed when QR-relevant fields change (Nominal Uang Jalan, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan). If you see this error, check whether those fields changed recently.

### 9.2 `"Already Redeemed"`

Someone scanned the QR first. Super Admin can check `voucher_redemptions`:

```sql
SELECT redeemed_at, source_ip, qr_token_used FROM voucher_redemptions WHERE voucher_id = '<voucher-id>';
```

### 9.3 Reprint Button Disappeared

Voucher is `redeemed`. Intentional. If additional allowance is needed, Super Admin issues `"Uang Jalan Tambahan"`.

## 10. Printing Issues

### 10.1 Print Includes the App Shell

The print route must be under `app/print/`, not `app/(app)/...`. Check `src/app/print/layout.tsx` contains only `<>{children}</>`.

### 10.2 QR Not Visible in Print

Check the print HTML contains a literal `<svg>` element, not `background-image`.

## 11. Frontend Issues

### 11.1 `"Simpan"` Clicked But Nothing Happens

Likely cause: React Hook Form validation is failing silently. Check `formState.errors`. Confirm the Zod resolver is wired to `createWorkOrderRequestSchema` from `src/modules/work-orders/create/create.schema.ts` (literal unions and constants come from `@terral/shared`).

### 11.2 Draft Does Not Persist

`localStorage` may be disabled (private browsing). `saveDraft` fails silently. Open DevTools Application tab and confirm the `terral:draft:*` key exists.

### 11.3 Autocomplete Returns No Results

Check the Network tab response for `/api/v1/master-data/<resource>?q=...`. If 200 with empty list:

```sql
SELECT code, name, is_active FROM customers WHERE name ILIKE '%pb%';
```

Soft-deleted rows (`is_active = false`) are excluded. Reactivate via Master Data UI.

## 12. Docker and Deployment Issues

### 12.1 Pulled Image But Container Still Runs Old Code

```bash
cd ~/terral-app
docker compose up -d --no-deps --force-recreate app
docker inspect --format='{{.Image}}' "$(docker compose ps -q app)"
docker images ghcr.io/pt-perkasa-pilar-utama/terral --format '{{.ID}} {{.Tag}}'
```

### 12.2 Container Exits Immediately

```bash
docker compose logs app --tail 100
```

Common causes:

| Cause                                      | Resolution                                                  |
| ------------------------------------------ | ----------------------------------------------------------- |
| Env validation failed                      | Fix `.env`, restart.                                        |
| DB not reachable                           | See §5.1.                                                   |
| Pending migration mismatched against image | Run `docker compose exec app bun dist/db/migrate.js` first. |

### 12.3 Nginx 502 Bad Gateway

```bash
docker compose ps
curl -sf http://127.0.0.1:3000/api/v1/health
sudo tail -100 /var/log/nginx/error.log
```

If the container is down, bring it up. If up and Nginx still fails, verify `proxy_pass` points to `127.0.0.1:3000`.

## 13. Performance Issues

### 13.1 Work Order List Slow

```sql
EXPLAIN ANALYZE
SELECT * FROM work_orders WHERE status = 'done' ORDER BY created_at DESC LIMIT 20;
```

Confirm `ix_work_orders_status_created_at` exists.

### 13.2 Audit Trail Slow

```sql
EXPLAIN ANALYZE
SELECT * FROM audit_logs WHERE created_at BETWEEN '2025-12-01' AND '2025-12-31' ORDER BY created_at DESC LIMIT 20;
```

Narrow the date range. Longer term: partition `audit_logs` by month (Phase 2).

## 14. Escalation

1. This guide.
2. A peer developer.
3. Tech Lead.
4. Production incidents: Tech Lead is the only person authorized to execute recovery (see [DEPLOYMENT_PLAN.md §8](DEPLOYMENT_PLAN.md)).

Before changing anything, capture: time of incident, exact error, affected user, intent. Include all four in the bug report.
