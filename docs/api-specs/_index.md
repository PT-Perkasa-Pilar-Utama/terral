# API Specification Index

## Terral: Logistic Mine App

**Version:** 1.1.0 | **Base URL:** `/api/v1`

---

## Endpoint Status Tracker

Legend: `OK` implemented and tested, `WIP` in progress, `TODO` not yet started, `SCAFFOLD` Tech Lead scaffold with hardcoded mock response.

### System / Health

```
TODO GET /health                    # aggregate
TODO GET /health/db
TODO GET /health/redis
TODO GET /health/s3
TODO GET /health/services           # per-module status
```

### Authentication

```
TODO POST /auth/login
TODO POST /auth/refresh
TODO POST /auth/logout
```

### Work Orders (SPK)

```
TODO GET    /work-orders                                  # list with status + filters
TODO POST   /work-orders                                  # "Kirim" of "Create SPK" (Fieldman 1 only)
TODO GET    /work-orders/:id                              # detail
TODO PATCH  /work-orders/:id                              # "Kirim" of "Edit SPK" (role + status scoped)
TODO POST   /work-orders/:id/submit                       # "Selesai": ongoing -> ready_to_process
TODO PATCH  /work-orders/:id/process                      # final "Kirim": ready_to_process -> done
TODO POST   /work-orders/:id/additional-travel-allowance  # Super Admin adds "Uang Jalan Tambahan"
TODO POST   /work-orders/:id/attachments                  # upload lampiran
TODO GET    /work-orders/:id/attachments                  # list lampiran with presigned URLs
TODO DELETE /work-orders/:id/attachments/:attachmentId    # remove (Others category only)
```

### Documents (print + QR)

```
TODO GET  /documents/work-orders/:id                              # SPK print HTML (2 copies)
TODO GET  /documents/vouchers/:id                                 # primary voucher print HTML with QR
TODO POST /documents/vouchers/:id/reprint                         # invalidate old QR, issue new
TODO POST /documents/vouchers/:id/redeem                          # QR scan callback
TODO GET  /documents/additional-vouchers/:id                      # additional voucher print HTML with QR
TODO POST /documents/additional-vouchers/:id/reprint              # invalidate old additional QR, issue new
```

### Audit

```
TODO GET  /audit                    # Edit History list with filter
TODO POST /audit/export             # XLSX export to S3 + presigned URL
```

### Storage

```
TODO POST /storage/upload                  # backend-proxied multipart upload
TODO GET  /storage/:key/presigned          # presigned download URL refresh
```

### Master Data

```
TODO GET    /master-data/customers
TODO POST   /master-data/customers                            # CRUD by Super Admin only
TODO PATCH  /master-data/customers/:id
TODO DELETE /master-data/customers/:id                        # soft delete (is_active = false)
TODO GET    /master-data/materials
TODO POST   /master-data/materials
TODO PATCH  /master-data/materials/:id
TODO DELETE /master-data/materials/:id
TODO GET    /master-data/locations                            # ?q= ?type=origin|destination|bidirectional
TODO POST   /master-data/locations
TODO PATCH  /master-data/locations/:id
TODO DELETE /master-data/locations/:id
TODO GET    /master-data/travel-allowance-rates
TODO POST   /master-data/travel-allowance-rates
TODO PATCH  /master-data/travel-allowance-rates/:id
TODO DELETE /master-data/travel-allowance-rates/:id
TODO GET    /master-data/travel-allowance-rates/lookup        # by (origin, destination)
TODO GET    /master-data/vehicles
TODO POST   /master-data/vehicles
TODO PATCH  /master-data/vehicles/:id
TODO DELETE /master-data/vehicles/:id
TODO GET    /master-data/drivers
TODO POST   /master-data/drivers
TODO PATCH  /master-data/drivers/:id
TODO DELETE /master-data/drivers/:id
TODO GET    /master-data/users
TODO POST   /master-data/users
TODO PATCH  /master-data/users/:id
TODO DELETE /master-data/users/:id                            # soft deactivate + force-logout
TODO POST   /master-data/users/:id/force-logout               # Super Admin blacklist all refresh tokens
```

There is no `/send` endpoint. In `"Create SPK"`, `"Simpan"` is a client-side localStorage draft save only (no API call, no validation). `"Kirim"` maps to `POST /work-orders` and is where uniqueness validation runs (AC-01.19, AC-01.20, AC-01.21). In `"Edit SPK"`, `"Kirim"` maps to `PATCH /work-orders/:id`. See [../technical-specs/05-module-definitions.md §5.8](../technical-specs/05-module-definitions.md).

---

## Files in This Directory

| File                                         | Covers                                                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| [01-conventions.md](01-conventions.md)       | Base URL, envelope, pagination, status codes, error codes, localization of error messages                   |
| [02-authentication.md](02-authentication.md) | Login, refresh, logout                                                                                      |
| [03-work-orders.md](03-work-orders.md)       | SPK CRUD, transitions, `"Uang Jalan Tambahan"`                                                              |
| [04-documents.md](04-documents.md)           | Print HTML, QR reprint, QR redeem                                                                           |
| [05-audit.md](05-audit.md)                   | Edit History list and XLSX export                                                                           |
| [06-storage.md](06-storage.md)               | File upload and presigned download                                                                          |
| [07-master-data.md](07-master-data.md)       | CRUD and autocomplete for customers, materials, locations, travel allowance rates, vehicles, drivers, users |
| [08-system.md](08-system.md)                 | Health endpoints (aggregate and per-dependency and per-module)                                              |
