# 10. Integration Points

## 10.1 AWS S3 (shared bucket)

- One bucket. Per-environment separation by key prefix.
- Prefixes:
  - `dev/work-orders/<work_order_number>/`
  - `test/work-orders/<work_order_number>/`
  - `prod/work-orders/<work_order_number>/`
  - `<env>/backups/YYYY-MM-DD.sql.gz` for DB dumps
  - `<env>/exports/audit/YYYY-MM-DD-<hash>.xlsx` for audit exports
- IAM: one service user with actions `s3:GetObject`, `s3:PutObject`, `s3:DeleteObject`, `s3:ListBucket` scoped to the bucket.
- Bucket versioning: ENABLED.
- Lifecycle: none in Phase 1.
- SDK: `Bun.s3`. Never import `@aws-sdk/client-s3`.

## 10.2 Redis

- One Redis instance on each DB machine. Used for three concerns:
  1. Daily work-order counter. Key `work-order:counter:YYMMDD`. Atomic `INCR`. TTL 48 hours.
  2. Rate limiting + refresh-token blacklist. Keys under `ratelimit:`, `auth:refresh:blacklist:`.
  3. Master-data cache. Keys under `mdcache:` with 60-second TTL. Invalidated by any POST / PATCH / DELETE to master-data routes.
- No Redis persistence required. Every use is either regeneratable (counter, cache) or short-lived (blacklist). Configure `maxmemory-policy allkeys-lru`.

## 10.3 QR Scan Redemption

Redemption URL embedded in each QR:

```
https://<env-host>/api/v1/documents/vouchers/<voucher_id>/redeem?t=<qr_token>
```

When the client scans the QR on a phone:

1. Parse `voucher_id` and `qr_token`.
2. Load `vouchers`. Return `409 QR_INVALIDATED` if `status != 'active'` or `qr_token` does not match.
3. Set `status = 'redeemed'`, `redeemed_at = now()`.
4. Insert `voucher_redemptions` with `qr_token_used`, `source_ip`, `redeemed_by = null`.
5. Write audit log entry `action = redeem_voucher`.
6. Render a Bahasa Indonesia confirmation page: `"Voucher berhasil dicairkan"`.

## 10.4 Email, SMS, WhatsApp

Out of scope for Phase 1. No outbound notifications are sent from Terral in Phase 1.

## 10.5 ERP or Finance Systems

Out of scope for Phase 1. Finance reconciles with the printed SPK and vouchers.

## 10.6 Master Data Import (one-off)

- Source: Excel spreadsheets provided by PT Bangun Djaya Sentosa.
- Target tables: `customers`, `materials`, `locations`, `vehicles`, `drivers`, `travel_allowance_rates`, `users`.
- Script: `scripts/import-master-data.ts`.
  - Reads each sheet.
  - Validates rows with Zod.
  - Upserts by `code` (or `plate_number` for vehicles, `username` for users).
  - `--dry-run` flag prints the diff without writing.
  - Writes one audit log entry per insert and update (`action = import`).
- Executed once per environment at kickoff.
