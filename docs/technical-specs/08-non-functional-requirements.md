# 8. Non-Functional Requirements

## 8.1 Performance Targets

| Requirement                                                                  | Target                                                           |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| API median latency for `GET` list and detail endpoints                       | <= 200 ms at the expected peak (<100 named users)                |
| API median latency for `"Create SPK"` `"Kirim"` and `"Proses SPK"` `"Kirim"` | <= 600 ms end-to-end including audit write, counter, voucher, QR |
| Master-data autocomplete                                                     | <= 120 ms on Redis cache hit; <= 300 ms on cache miss            |
| Print HTML generation                                                        | <= 400 ms                                                        |
| Audit trail list query                                                       | <= 500 ms for typical date ranges (1 month, <= 10 k rows)        |
| Audit XLSX export                                                            | <= 5 s for 10 k rows                                             |
| Reporting list query (one page, filtered, 62-day window)                     | <= 500 ms for a typical ~1 k-row dataset                         |
| Reporting XLSX export (all pages, single sheet)                              | <= 5 s for ~1 k rows                                             |
| Initial SPA load on a typical office network                                 | <= 2.5 s to interactive                                          |

Targets assume the capacity in [8.2](#82-capacity-and-scale). They are design guardrails, not contractual SLAs.

## 8.2 Capacity and Scale

| Dimension                | Phase 1 target                          |
| ------------------------ | --------------------------------------- |
| Named users              | under 100 across all roles              |
| Work orders per day      | ~200                                    |
| Work orders per year     | ~50 k                                   |
| Attachments per SPK      | 4 mandatory plus up to several `others` |
| Attachment size          | up to 10 MB per file                    |
| Audit rows per day       | ~1 k at peak                            |
| S3 object count per year | ~500 k                                  |

A single app machine and a single DB machine handle these targets with headroom. Horizontal scaling is not in scope for Phase 1.

## 8.3 Availability

- Target: 99% during business hours (07:00 to 19:00 WIB), Monday to Saturday.
- Scheduled maintenance window: Sunday 00:00 to 06:00 WIB.
- MTTR target for an unscheduled production outage: 60 minutes.

## 8.4 Data Integrity

- Every multi-table write runs inside `db.transaction()`.
- Audit log writes are part of the originating transaction.
- Foreign keys declared on every relationship. `ON DELETE RESTRICT` for master data references; `ON DELETE CASCADE` for work-order-owned children (`work_order_volumes`, `work_order_attachments`).
- Unique constraints guard business invariants: one active voucher per `(work_order_id, type)`; unique `work_order_number`, `delivery_note_number`, `delivery_order_number` (non-null).

## 8.5 Browser and Device Support

| Surface       | Support                                                                        |
| ------------- | ------------------------------------------------------------------------------ |
| UI            | Latest 2 versions of Chrome, Firefox, Edge (Chromium), Safari                  |
| Print output  | Browser print dialog only                                                      |
| Screen sizes  | Desktop first (>= 1280 px). Mobile is not in scope.                            |
| Accessibility | WCAG 2.1 AA for form fields, color contrast, keyboard navigation on core forms |

## 8.6 Localization

- All UI strings are Bahasa Indonesia. Code-side identifiers are English.
- Dates use `id-ID` locale. Display `DD MMMM YYYY` (e.g. `10 Januari 2026`) or `DD-MM-YYYY` in tables. Stored as ISO 8601.
- Currency: `IDR` only. Format: `Rp 500.000` (dot as thousand separator).

## 8.7 Logging

### 8.7.1 Format and Destination

- Structured JSON to stdout. One line per event. Fields: `timestamp`, `level`, `module`, `request_id`, `user_id`, `route`, `status`, `duration_ms`, `message`, plus event-specific fields.
- `request_id` is minted in middleware and included in the response header `x-request-id`.
- Never log passwords, tokens, JWTs, QR tokens, draft contents, or presigned URLs.

### 8.7.2 Rotation and Retention

- Docker's `json-file` driver is configured with:
  - `max-size=50m`
  - `max-file=10`

  That caps each container's log at ~500 MB disk. Configured in the hosted app and DB Compose files: `deploy/{dev,test,prod}/docker-compose.app.yml` and `deploy/{dev,test,prod}/docker-compose.db.yml`.

- Nginx rotates via the host's `logrotate`:
  - `daily`, `rotate 14` (two weeks of access and error logs retained).
  - `compress`, `delaycompress`, `missingok`, `notifempty`, `create 0640 www-data adm`.
- Postgres: container logs follow the same `json-file` driver settings. Query-level logs go through the container stream.
- Audit log (business-level): stored in the `audit_logs` table. Retention: 3 years minimum (compliance). Archival beyond 3 years is a Phase 2 decision.
- No external log aggregator in Phase 1. Operators tail logs with `docker compose logs -f`.

## 8.8 Recoverability

- Database backup: nightly `pg_dump` from the DB machine, pushed to `s3://terral-shared/<env>/backups/YYYY-MM-DD.sql.gz`. 30-day retention.
- S3 versioning enabled on the bucket. Accidental deletes restorable by hand.
- Application rollback: redeploy a prior GHCR tag. See [../DEPLOYMENT_PLAN.md §6](../DEPLOYMENT_PLAN.md).

## 8.9 Compliance

- Audit log retention: 3 years minimum.
- No customer PII beyond the `customers` master record (company-level info).
- Employee PII: name, username, and optional driver `id_card_number` / `driver_license_number`.
- Data subject requests are handled manually by the IT Admin. The system is not regulated under GDPR because subjects are internal employees and corporate customers.

## 8.10 Domains (Phase 1)

| Environment | URL                                          |
| ----------- | -------------------------------------------- |
| Dev         | `https://dev.terral.devoutsys.com`           |
| Test        | `https://test.terral.devoutsys.com`          |
| Prod        | TBD (assigned before the production cutover) |
