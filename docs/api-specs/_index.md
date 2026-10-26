# API Specification Index

## Terral: Logistic Mine App

**Version:** 2.1.0 | **Base URL:** `/api/v1`

---

## Endpoint Status Tracker

Legend: `OK` implemented and tested, `WIP` in progress, `TODO` not yet started, `SCAFFOLD` Tech Lead scaffold with hardcoded mock response.

### System / Health

```
OK GET /health                    # aggregate
OK GET /health/db
OK GET /health/redis
OK GET /health/s3
OK GET /health/services           # per-module status
```

### Authentication

```
OK POST /auth/login
OK POST /auth/refresh
OK POST /auth/logout
```

### Work Orders (SPK)

```
OK       GET    /work-orders                                  # list with status + filters
OK       POST   /work-orders                                  # "Kirim" of "Create SPK" (Fieldman 1 only)
OK       POST   /work-orders/check-duplicate                  # pre-submit uniqueness probe
OK       GET    /work-orders/:id                              # detail
OK       PATCH  /work-orders/:id                              # "Kirim" of "Edit SPK" (role + status scoped)
OK       POST   /work-orders/:id/submit                       # "Selesai": ongoing -> ready_to_process
OK       PATCH  /work-orders/:id/process                      # final "Kirim": ready_to_process -> done
SCAFFOLD POST   /work-orders/:id/additional-travel-allowance  # Super Admin adds "Uang Jalan Tambahan"
OK       POST   /work-orders/:id/attachments                  # upload lampiran
OK       GET    /work-orders/:id/attachments                  # list lampiran with presigned URLs
OK       DELETE /work-orders/:id/attachments/:attachmentId    # remove (others category only)
```

### Documents (print + QR)

```
OK       GET  /documents/work-orders/:id                        # SPK print HTML (2 copies)
OK       GET  /documents/vouchers/:id                           # primary voucher print HTML with QR
SCAFFOLD POST /documents/vouchers/:id/reprint                   # increment reprint_count, same QR (AC-26.02)
TODO     GET  /documents/vouchers/scan                          # Kasir: resolve QR -> Informasi Voucher (AC-29.02)
TODO     POST /documents/vouchers/:id/redeem                    # Kasir "Bayar" redeem; records redeemed_by (US-29)
TODO     GET  /documents/voucher-redemptions                    # Kasir global "Riwayat Pencairan" + totals (US-28)
SCAFFOLD GET  /documents/additional-vouchers/:id                # additional voucher print HTML with QR
SCAFFOLD POST /documents/additional-vouchers/:id/reprint        # increment reprint_count, same QR (AC-26.02)
```

### Audit

```
OK   GET  /audit                  # Edit History list with filter
TODO GET  /audit/record-options   # Record ID filter dropdown source (AC-14.02)
OK   POST /audit/export           # XLSX binary stream (Content-Disposition attachment)
```

### Storage

```
OK POST /storage/upload                  # backend-proxied multipart upload
OK GET  /storage/:key/presigned          # presigned download URL refresh
```

### Master Data

Only the entity list endpoints and the travel-allowance lookup are currently real. Every write (`POST` / `PATCH` / `DELETE`), the travel-allowance-rates list, all `users`, `suppliers`, and `categories` endpoints, and all import/export/template endpoints are Sprint-0 / Sprint-4 scaffolds. See [07-master-data.md](07-master-data.md) for schemas and business rules.

```
OK       GET    /master-data/customers
SCAFFOLD POST   /master-data/customers                                # CRUD by Super Admin only
SCAFFOLD PATCH  /master-data/customers/:id
SCAFFOLD DELETE /master-data/customers/:id                            # soft delete (is_active = false)
SCAFFOLD GET    /master-data/customers/template                       # Excel template download
SCAFFOLD POST   /master-data/customers/import                         # multipart Excel import
SCAFFOLD GET    /master-data/customers/export                         # Excel export

OK       GET    /master-data/materials
SCAFFOLD POST   /master-data/materials
SCAFFOLD PATCH  /master-data/materials/:id
SCAFFOLD DELETE /master-data/materials/:id
SCAFFOLD GET    /master-data/materials/template
SCAFFOLD POST   /master-data/materials/import
SCAFFOLD GET    /master-data/materials/export

OK       GET    /master-data/locations                                # ?q= ?type=origin|destination|bidirectional
SCAFFOLD POST   /master-data/locations
SCAFFOLD PATCH  /master-data/locations/:id
SCAFFOLD DELETE /master-data/locations/:id
SCAFFOLD GET    /master-data/locations/template
SCAFFOLD POST   /master-data/locations/import
SCAFFOLD GET    /master-data/locations/export

SCAFFOLD GET    /master-data/travel-allowance-rates
SCAFFOLD POST   /master-data/travel-allowance-rates
SCAFFOLD PATCH  /master-data/travel-allowance-rates/:id
SCAFFOLD DELETE /master-data/travel-allowance-rates/:id
OK       GET    /master-data/travel-allowance-rates/lookup            # by (origin, destination, vehicle_category)
SCAFFOLD GET    /master-data/travel-allowance-rates/template
SCAFFOLD POST   /master-data/travel-allowance-rates/import
SCAFFOLD GET    /master-data/travel-allowance-rates/export

SCAFFOLD GET    /master-data/suppliers                                # New: Sprint 4 (US-22)
SCAFFOLD POST   /master-data/suppliers
SCAFFOLD PATCH  /master-data/suppliers/:id
SCAFFOLD DELETE /master-data/suppliers/:id
SCAFFOLD GET    /master-data/suppliers/template
SCAFFOLD POST   /master-data/suppliers/import
SCAFFOLD GET    /master-data/suppliers/export

OK       GET    /master-data/vehicles
SCAFFOLD POST   /master-data/vehicles
SCAFFOLD PATCH  /master-data/vehicles/:id
SCAFFOLD DELETE /master-data/vehicles/:id
SCAFFOLD GET    /master-data/vehicles/template
SCAFFOLD POST   /master-data/vehicles/import
SCAFFOLD GET    /master-data/vehicles/export

OK       GET    /master-data/drivers
SCAFFOLD POST   /master-data/drivers
SCAFFOLD PATCH  /master-data/drivers/:id
SCAFFOLD DELETE /master-data/drivers/:id
SCAFFOLD GET    /master-data/drivers/template
SCAFFOLD POST   /master-data/drivers/import
SCAFFOLD GET    /master-data/drivers/export

SCAFFOLD GET    /master-data/users                                    # Super Admin only (list + write)
SCAFFOLD POST   /master-data/users
SCAFFOLD PATCH  /master-data/users/:id
SCAFFOLD DELETE /master-data/users/:id                                # soft deactivate + force-logout
SCAFFOLD POST   /master-data/users/:id/force-logout                   # Super Admin blacklist all refresh tokens

SCAFFOLD GET    /master-data/categories                               # New: Sprint 4 (US-25)
SCAFFOLD POST   /master-data/categories
SCAFFOLD PATCH  /master-data/categories/:id
SCAFFOLD DELETE /master-data/categories/:id
```

### Reporting (Sprint 5, Super Admin)

`{report}` = `purchase-haulage` | `purchase-material` | `sale-material` | `sale-haulage` | `travel-allowance` (5 "Rekapitulasi" pages). Not yet built. See [08-reporting.md](08-reporting.md).

```
TODO GET /reporting/:report                    # list rows + totals + visible columns (done SPKs, 62-day window)
TODO GET /reporting/:report/filter-options     # cascading dropdown values (AC-R04.*, R06.*)
TODO GET /reporting/:report/export             # XLSX binary, all pages one sheet (US-R32)
```

There is no `/send` endpoint. In `"Create SPK"`, `"Simpan"` is a client-side localStorage draft save only (no API call, no validation). `"Kirim"` maps to `POST /work-orders` and is where uniqueness validation runs (AC-01.19, AC-01.20, AC-01.21). In `"Edit SPK"`, `"Kirim"` maps to `PATCH /work-orders/:id`. See [../technical-specs/05-module-definitions.md §5.8](../technical-specs/05-module-definitions.md).

---

## Files in This Directory

| File                                         | Covers                                                                                                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [01-conventions.md](01-conventions.md)       | Base URL, envelope, pagination, status codes, error codes, localization of error messages                                                                   |
| [02-authentication.md](02-authentication.md) | Login, refresh, logout                                                                                                                                      |
| [03-work-orders.md](03-work-orders.md)       | SPK CRUD, transitions, `"Uang Jalan Tambahan"`                                                                                                              |
| [04-documents.md](04-documents.md)           | Print HTML, QR reprint, Kasir scan + redeem, global `"Riwayat Pencairan"`                                                                                   |
| [05-audit.md](05-audit.md)                   | Edit History list and XLSX export                                                                                                                           |
| [06-storage.md](06-storage.md)               | File upload and presigned download                                                                                                                          |
| [07-master-data.md](07-master-data.md)       | CRUD, import/export/template, and autocomplete for customers, materials, locations, travel allowance rates, suppliers, vehicles, drivers, users, categories |
| [08-reporting.md](08-reporting.md)           | Read-only purchase/sale reports over `done` SPKs: list, cascading filter-options, XLSX export (Super Admin, Sprint 5)                                       |
| [09-system.md](09-system.md)                 | Health endpoints (aggregate and per-dependency and per-module)                                                                                              |
