# 1. Overview

The Logistic Mine App (codename **Terral**) is the internal digital platform for PT Bangun Djaya Sentosa's mining logistics operation. It replaces the manual Surat Perintah Kerja (SPK) paperwork with a single system where work orders are created, processed, and archived with a full audit trail.

> **Terminology.** Domain terms such as `"SPK"`, `"Surat Jalan"`, `"Uang Jalan"`, `"Voucher"`, `"Nopol"`, `"Lokasi Asal"`, `"Lokasi Tujuan"`, `"Jenis Order"` are defined in [../GLOSSARY.md](../GLOSSARY.md). Quotation marks are used throughout the docs when a Bahasa Indonesia label appears inside English prose.

> **Language policy.** All UI copy is Bahasa Indonesia (button `"Simpan"`, label `"Tanggal Order"`, toast `"SPK berhasil disimpan. Lanjut Kirim SPK"`). All code identifiers, schema column names, and API field names are English. The mapping between the two is maintained in the glossary and in the column tables of [06-data-model.md](06-data-model.md).

## 1.1 Goals

- Enforce the SPK lifecycle across Fieldman 1 to Fieldman 2 to Super Admin.
- Generate a unique work order number per day in the `YYMMDD-XXXX` format. The daily counter resets at 00:00 Asia/Jakarta.
- Auto-fill the `"Uang Jalan Dimuka"` amount from the master travel-allowance rates so drivers receive a consistent pre-approved value.
- Produce printable SPK and voucher documents with a QR code that the client can scan to redeem the voucher.
- Track every data change in an immutable audit trail, queryable by record, user, date, or field.
- Scope every edit and every action to the caller's role.

## 1.2 Scope by Module

Phase 1 in-scope items grouped by the module that owns them. Out-of-scope items are kept together at the end.

### Auth

- Username + password login, no email.
- JWT access token in an `HttpOnly` cookie for browser API calls; bearer tokens remain supported for non-browser clients. Refresh token in a separate `HttpOnly` cookie.
- Logout invalidates the refresh token.
- Four roles: Fieldman 1, Fieldman 2, Super Admin, Cashier. The Cashier is a voucher-redemption-only role (scan QR, view `"Riwayat Pencairan"`); no SPK or master-data access.

### Work Order (SPK)

- `"Create SPK"` form with master-data autocomplete, uniqueness validation on `"No. Surat Jalan"` and `"Nomor DO"`, and conditional mandatory fields driven by `"Jenis Order"`.
- Draft-save to browser local storage via the `"Simpan"` button. Server submit via the `"Kirim"` button (see [05-module-definitions.md §5.8](05-module-definitions.md)).
- Status pipeline: `ongoing -> ready_to_process -> done`. Display-number prefix on `done`.
- `"Edit SPK"` scoped per role + status. Super Admin can edit every field; Fieldman cannot edit `"Jenis Order"` and cannot edit the `"Uang Jalan Dimuka"` nominal (Super Admin only), though Fieldman may toggle the `"Uang Jalan Dimuka"` checkbox (AC-10.02).
- `"Proses SPK"` three-section flow with per-field pencil edits and per-section `"Save"` plus footer `"Kirim"`.
- `"Uang Jalan Tambahan"`, issued by Super Admin on SPKs whose primary voucher is redeemed.

### Documents

- Print HTML for SPK (2 copies per AC-04.01) and voucher (1 copy, with QR).
- Reprint voucher increments `reprint_count` and keeps same QR (AC-26.02). QR is only refreshed when QR-relevant fields change (Nominal UJ, Nama Sopir, Nomor Kendaraan, Alamat Asal, Alamat Tujuan).
- Cashier scans a voucher QR in-app: a scan lookup resolves the token to `"Informasi Voucher"`, then redeem moves the voucher to `redeemed`, records the redeeming Cashier, flips the SPK voucher status to `"Terbayar"`, and hides the reprint action (US-29).
- `"Riwayat Pencairan"`: a global redemption list with totals is the Cashier landing page (US-28); the same data, scoped to one SPK, appears in Detail SPK (AC-11.06).
- Print HTML for `"Uang Jalan Tambahan"` voucher is independent of the primary voucher.

### Storage

- Upload and presigned-download for `"Lampiran SPK"` (four mandatory categories + one open category).

### Audit

- Immutable audit log for every write.
- Audit Trail page for Super Admin with filter by record, date range, module, and action.
- XLSX export, tracked by its own audit entry.

### Master Data

- CRUD for customers, materials, locations, vehicles, drivers, travel allowance rates, and users. Super Admin only.
- One-off Excel-to-DB import script, to be written when the Excel sheets are delivered.

### Reporting (Sprint 5, Super Admin)

- Five read-only `"Rekapitulasi"` report pages, each over `done` SPKs (the sidebar menu group is still `"Reporting"`; only the page labels read `"Rekapitulasi"`): Pembelian Jasa Angkut (US-R01–R06), Pembelian Material (US-R07–R12), Penjualan Material (US-R13–R18), Penjualan Jasa Angkut (US-R19–R24), and Uang Jalan (US-R25–R30).
- Cross-cutting on all five: default row order by Tanggal SPK (ascending; US-R31 column sorting carries no acceptance criteria and is deferred), 10 rows per page, and `"Export Report"` to a single-sheet XLSX (US-R32).
- Cascading filters (Tanggal, then entity dropdowns), a 62-day max date window, filter-driven column auto-hide, and recomputed Total rows. Resolved in [13-reporting-strategy.md](13-reporting-strategy.md); the filter-order and column-hide matrices live in `../business/acceptance-criteria-breakdown/mrtm-filter-order.md` and `mrtm-table-columns.md`.
- The purchase/sale financial columns (`HARSAT`, `DPP`, `PPN`, `TOTAL`) render empty (`-`) in this phase; see Out of Scope and Assumption 12. The Uang Jalan report is the exception: its `"UANG JALAN"` column is `work_orders.travel_allowance_amount`, which exists today, so that report carries real values now.

### System

- Aggregate health endpoint plus one endpoint per dependency (DB, Redis, S3) and one per module.

### Out of Scope (Phase 1)

- Notification history UI.
- Forgot-password or password-reset flow.
- Mobile native app.
- SMS or WhatsApp notifications.
- Finance or ERP integration.
- Reporting purchase/sale financial values (`HARSAT`, `DPP`, `PPN`, `TOTAL`) and their source: deferred to a next-phase finance module. The columns exist in the four purchase/sale report tables but stay empty (`-`) until then. (`PPH21/23` is not a reporting column.) The Uang Jalan report is not affected: its `UANG JALAN` value is sourced today.
- PDF-templated print output. Phase 1 uses the browser print dialog.
- Full-text search over the SPK archive.

## 1.3 User Base

- Total users: under 100. Role shares are not fixed and will shift with the organization; no approximate count per role is promised.
- Fieldman 1, Fieldman 2, and Super Admin land on `/work-orders/ongoing` after login; Cashier lands on `"Pencairan Uang Jalan"` (AC-27.01).

## 1.4 Business Workflow Summary

```
Fieldman 1:
  INPUT spk = { customer, origin, destination, vehicle, driver, ... }
  IF has_travel_allowance:
    travel_allowance_amount = lookup(travel_allowance_rates, origin, destination)
  status = "ongoing"
  work_order_number = generate("YYMMDD-XXXX")   # daily reset, Redis INCR fallback to counters table
  SAVE work_order
  PRINT work_order (2 copies), primary voucher (1 copy if applicable)

Super Admin:
  MONITOR ongoing work orders
  IF needs extra allowance AND primary voucher is redeemed:
    add_additional_allowance(amount)            # issues a secondary voucher with its own QR

Fieldman 2:
  RECEIVE ongoing work order
  click "Selesai"                                # transitions ongoing to ready_to_process
  OPEN proses work order
  fill section II volume:
    loading_volume_tons, unloading_volume_tons, density_tons, density_m3, completion_date
    loading_volume_m3 = loading_volume_tons * density_m3 / density_tons
    unloading_volume_m3 = unloading_volume_tons * density_m3 / density_tons
    volume_difference_tons = loading_volume_tons - unloading_volume_tons
    volume_difference_m3 = volume_difference_tons * density_m3 / density_tons
  fill section III attachments (4 mandatory + optional "others")
  click "Kirim"                                   # transitions ready_to_process to done
  display_number assigned: <order_type>.<vehicle_type>.<work_order_number>

Cashier:
  LOGIN -> land on "Riwayat Pencairan"             # global redemption list + totals
  click "Scan Voucher"
  scan voucher QR -> resolve token to "Informasi Voucher"
  confirm redeem:
    voucher.status = redeemed, redeemed_by = cashier, redeemed_at = now()
    SPK voucher pill: "Belum Terbayar" -> "Terbayar"
```

## 1.5 Assumptions and Known Constraints

1. UI copy is Bahasa Indonesia; schema and API identifiers are English.
2. Notification history and forgot-password flows are deferred to Phase 2.
3. `"Create SPK"` server-side validation is limited to `delivery_note_number` and `delivery_order_number` uniqueness plus mandatory and FK checks. `"Jenis Order"` drives the mandatory flag on `material_id` and `delivery_order_number` (AC-01.17, AC-01.18).
4. `work_order_number` uses `YYMMDD-IIII` with daily reset. Weekly or monthly reset is explicitly rejected for Phase 1 to avoid collision risk.
5. QR codes are scanned on the client's device. The redeem page runs on the server and marks the voucher as `redeemed`. The `"Reprint Voucher UJ"` action disappears after that.
6. Reprint voucher issues a new QR token and invalidates the previous one. Only one `active` token per `(work_order_id, voucher type)` at a time.
7. `"Edit SPK"` re-validates `delivery_note_number` and `delivery_order_number` uniqueness when those fields change.
8. Editing `origin_location_id` or `destination_location_id` recomputes `travel_allowance_amount`. If the primary voucher is already `redeemed`, the stored amount updates but no new primary voucher is issued; Super Admin can issue an `"Uang Jalan Tambahan"` if needed (AC-10.06).
9. Master data is not yet delivered. A one-off Excel-to-DB script (`scripts/import-master-data.ts`) ships once the Excel sheets arrive.
10. `"Simpan"` saves the form state to local storage for that user. `"Kirim"` hits the API and clears the draft. See [05-module-definitions.md §5.8](05-module-definitions.md).
11. The `"Cetak SPK"` output is the browser print dialog. No dedicated PDF template is in scope for Phase 1.
12. Reporting is a read model over existing SPK data; it adds no write path and no new transactional tables. The purchase/sale financial columns (`HARSAT`, `DPP`, `PPN`, `TOTAL`) have no source yet and render as `-`; a next-phase finance module will populate them. The Uang Jalan report instead shows `work_orders.travel_allowance_amount`, which exists today. `"Nama Pemasok"` on the purchase reports is sourced from the Pemasok (suppliers) master, resolved per-SPK via the vehicle (`work_orders.vehicle -> vehicles.supplier_id`, external vehicles). This is the agreed interim (grooming E3) and needs no new column; a dedicated per-SPK supplier (esp. the material vendor) may be added later with the finance module. Reporting Pembelian Jasa Angkut includes only `done` external-vehicle SPKs (grooming E4).
