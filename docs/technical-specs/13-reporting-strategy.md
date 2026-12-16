# 13. Reporting Strategy

The five Sprint 5 report pages (`"Rekapitulasi Pembelian Jasa Angkut Kendaraan Eksternal"`,
`"Rekapitulasi Pembelian Material"`, `"Rekapitulasi Penjualan Material"`,
`"Rekapitulasi Penjualan Jasa Angkut"`, `"Rekapitulasi Uang Jalan"`) share one
behaviour set: a `done`-only read model, cascading filters that fire on change
(no submit button), a 62-day date window, filter-driven column auto-hide,
recomputed Total rows, and a single-sheet XLSX
export. This document is the single source of truth for that behaviour. The
sidebar menu group stays `"Reporting"`; only the page labels read
`"Rekapitulasi"`. The backend lives in `modules/reporting/`; the read model is
defined in [06-data-model.md §6.8](06-data-model.md); the Superadmin page design
is in `../business/textual-design-superadmin.md`; the acceptance criteria are
`../business/acceptance-criteria-breakdown/acceptance-criteria-sprint-5.md`
(US-R01–US-R32).

> If a behaviour appears in this document, do **not** repeat it in a card.
> Cards cite this section. If a decision changes, update this file first and
> link the PR.

## 13.1 Decision matrix

| Concern           | Decision                                                                                                                                                                                                                                                                                                     | Rationale                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rows included     | Only `work_orders.status = 'done'`, then scoped per report (see §13.2): `purchase-material` and `sale-material` to `order_type = 'trucking_material'`; `sale-haulage` to `order_type = 'trucking_only'`; `purchase-haulage` to external-vehicle SPKs (any order type)                                        | Reporting is a record of completed work. The material reports cover Trucking & Material jobs; the sale-haulage report covers Trucking Only jobs; purchase-haulage is buying haulage from an external supplier, so internal-vehicle rows (no supplier) are excluded (AC-R01.04, R07.03, R13.03, R19.03, R25.03; grooming E4). |
| Date basis        | `work_orders.order_date` (Tanggal SPK), not `created_at`                                                                                                                                                                                                                                                     | The Tanggal column is the SPK date (AC-R01.05, R07.04, R13.04, R19.04, R25.04).                                                                                                                                                                                                                                              |
| Filter trigger    | Every filter change re-fetches immediately; there is **no** "Terapkan"/submit button                                                                                                                                                                                                                         | The AC go straight from "pilih di dropdown" to "sistem menampilkan tabel" (US-R02 etc.).                                                                                                                                                                                                                                     |
| Default row order | Tanggal, oldest to newest                                                                                                                                                                                                                                                                                    | Engineering default. US-R31 (column sorting) carries no acceptance criteria and is out of scope this phase; the table ships with this fixed order and no sort control.                                                                                                                                                       |
| Date default      | Current calendar month, day 1 to today, in Asia/Jakarta                                                                                                                                                                                                                                                      | AC-R01.02 / R07.01 / R13.01 / R19.02 / R25.02.                                                                                                                                                                                                                                                                               |
| Date window       | Any date up to today selectable as a start date; future end dates not selectable; max span 62 days; single day allowed (inclusive); computed in Asia/Jakarta                                                                                                                                                 | AC-R03.\*, R09.\*, R15.\*, R21.\*, R27.\* (grooming T4).                                                                                                                                                                                                                                                                     |
| Date errors       | End before start -> "Tanggal akhir tidak boleh lebih awal dari tanggal awal"; empty range -> "Data tidak ditemukan"                                                                                                                                                                                          | AC-R03.05, AC-R03.06.                                                                                                                                                                                                                                                                                                        |
| Filter model      | Cascading: a child dropdown is disabled until its parent holds a value; changing a parent resets all descendants to default AND rescopes the child's options to the parent (the child only lists values that occur under the selected parent)                                                                | AC-R04.\*, R10.\*, R16.\*, R22.\*, R28.\*; order matrix in `mrtm-filter-order.md`.                                                                                                                                                                                                                                           |
| Filter input      | Large master lists (Nama Pemasok, Nama Pelanggan, Nama Material, Nama Sopir, Lokasi Asal, Lokasi Tujuan) use a searchable **autocomplete** (server-backed). The small fixed **Jenis Kendaraan** list and the sale-haulage-only **Jenis Kuantitas** list use a plain dropdown. Tanggal is a date-range picker | Avoid shipping thousands of options to the browser; small lists do not need search (grooming T5).                                                                                                                                                                                                                            |
| Filter search     | Per-word tokenized, case-insensitive, substring per word (AC-R06.06). Intended to reuse the UAT card BE-CR-04 `tokenizeSearch`; that CR has not run yet, so reporting implements the same behaviour and consolidates later                                                                                   | grooming T5.                                                                                                                                                                                                                                                                                                                 |
| Column auto-hide  | A filter resolving to one value labels `<nama> (SATU)` and hides its table column; otherwise `BEBERAPA / SEMUA <...>` and the column shows. NOPOL never hides                                                                                                                                                | AC-R05.01, R11.01, R17.01, R23.01, R29.01; matrix in `mrtm-table-columns.md`.                                                                                                                                                                                                                                                |
| Pagination        | Fixed **10 rows per page**, not customizable (unlike the master-data lists). The Total row is shown **below** the table                                                                                                                                                                                      | grooming E5, T6.                                                                                                                                                                                                                                                                                                             |
| Total row         | Recomputed over the full filtered set (not just the page). Empty financial cells show `-`                                                                                                                                                                                                                    | AC-R02.06, R08.05, R14.06, R20.06, R26.06; grooming T7.                                                                                                                                                                                                                                                                      |
| Financial columns | `HARSAT`, `DPP`, `PPN`, `TOTAL` rendered `-` on the four purchase/sale reports; no source this phase. `PPH21/23` is not a column                                                                                                                                                                             | Deferred to the next-phase finance module (AC-R01.06, R07.05, R13.05, R19.06, R25.05; grooming E2).                                                                                                                                                                                                                          |
| Uang Jalan values | The `UANG JALAN` column and its Total are real (latest redeemed `primary` voucher amount, else 0)                                                                                                                                                                                                            | Not a purchase/sale financial; sourced today.                                                                                                                                                                                                                                                                                |
| Loading           | Standard loading spinner (same as master-data lists); the Export button is disabled while loading. No bespoke progress bar                                                                                                                                                                                   | grooming E1/T3.                                                                                                                                                                                                                                                                                                              |
| Export gate       | `"Export Report"` disabled until the table has finished loading                                                                                                                                                                                                                                              | AC-R32.01.                                                                                                                                                                                                                                                                                                                   |
| Export format     | Single `.xlsx` sheet, all pages merged, two title rows (`PT. BANGUN DJAJA SENTOSA` + report name), filter-value header lines, table, Total row. Filename uses underscores between parts: `Rekapitulasi_<Page>_<YYYYMMDD>_<HHMM>.xlsx`                                                                        | AC-R32.02–R32.07; grooming T9. PDF export is not in scope (Excel only; PDF pending re-confirmation, grooming E7).                                                                                                                                                                                                            |
| Export audit      | Every export writes an `audit_logs` row (`module = reporting`, `action = report_export`) with report type + applied filters, in the same transaction as the fetch                                                                                                                                            | Security: data egress is traced (grooming V1). Same pattern as `audit_export`.                                                                                                                                                                                                                                               |

## 13.2 Per-report filters and columns

Cascading order is left to right; the first filter is always Tanggal.

| Report                | Filters (cascading order)                                                             | Auto-hide columns (when filter = one value)                                      |
| --------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Pembelian Jasa Angkut | Tanggal, Nama Pemasok, Lokasi Asal, Lokasi Tujuan, Jenis Kendaraan                    | NAMA PEMASOK, ASAL, TUJUAN (NOPOL always shown; Jenis Kendaraan filters NOPOL)   |
| Pembelian Material    | Tanggal, Nama Pemasok, Nama Material                                                  | NAMA PEMASOK, NAMA MATERIAL                                                      |
| Penjualan Material    | Tanggal, Nama Pelanggan, Jenis Kendaraan, Nama Material                               | by value counts of Nama Pelanggan (per MRTM)                                     |
| Penjualan Jasa Angkut | Tanggal, Nama Pelanggan, Lokasi Asal, Lokasi Tujuan, Jenis Kendaraan, Jenis Kuantitas | NAMA PELANGGAN, ASAL, TUJUAN (NOPOL always shown); QTY group per Jenis Kuantitas |
| Uang Jalan            | Tanggal, Nama Sopir, Jenis Kendaraan, Lokasi Asal, Lokasi Tujuan                      | per MRTM (NOPOL + JENIS KENDARAAN columns always shown)                          |

Each dropdown's option list is fetched lazily from `GET /reporting/{report}/filter-options` when the dropdown opens and re-fetched whenever an ancestor changes; all filters remain selectable from the start, while option narrowing strictly follows whitelisted rules without reverse narrowing to root parents. Parent filters do not gate sub-filter interactivity. The `"Jenis Kendaraan"` filter holds the **vehicle category** (DT TRONTON, etc.) via `vehicles.vehicle_category_id`. (The master-data Kendaraan page labels the vehicle-category field "Jenis Kendaraan" (US-R00), so the report uses the same label; the column name `vehicle_category_id` is unchanged, only the display label. The SPK form's internal/external `vehicle_type` field is not a reporting filter.) On the Uang Jalan report, `JENIS KENDARAAN` is also a visible column. Uang Jalan columns are distinct: NO, TANGGAL, NAMA SOPIR, NOPOL, JENIS KENDARAAN, NO. S/J BDS, NAMA MATERIAL, ASAL, TUJUAN, UANG JALAN (no QTY, no purchase/sale financials).

**Per-report row scope.** Beyond `status = 'done'`: Pembelian Material and Penjualan Material include only `order_type = 'trucking_material'` SPKs; Penjualan Jasa Angkut includes only `order_type = 'trucking_only'` SPKs; Pembelian Jasa Angkut includes only external-vehicle SPKs (any order type); Uang Jalan includes `done` SPKs that carry a travel allowance. A single Trucking & Material SPK can therefore appear on more than one report (its material purchase, its material sale, and — if it used an external vehicle — its haulage purchase).

**Nama Pemasok source.** On Pembelian Jasa Angkut the `NAMA PEMASOK` column and filter come from the external vehicle's supplier (`vehicles.supplier_id -> suppliers.name`). On Pembelian Material they come instead from the **origin location** (`origin_location_id -> locations.name`) — for a material purchase the pickup point is the vendor. The label stays "Nama Pemasok" on both reports; only the source differs, so Pembelian Material's "Nama Pemasok" dropdown is populated from origin locations, not the suppliers master.

**Penjualan Jasa Angkut quantity columns.** This report replaces the single QTY (TON)/(M3) pair with six volume columns: QTY LOADING (TON), QTY LOADING (M3), QTY UNLOADING (TON), QTY UNLOADING (M3), SELISIH LOAD-UNLOAD (TON), SELISIH LOAD-UNLOAD (M3) (sources in [06-data-model.md §6.8](06-data-model.md)). Its extra **Jenis Kuantitas** filter (cascades after Jenis Kendaraan, single-value, options `QTY LOADING` / `QTY UNLOADING` / `SEMUA JENIS`, default semua) selects which quantity group shows: `QTY LOADING` hides the UNLOADING + SELISIH columns, `QTY UNLOADING` hides the LOADING + SELISIH columns, `SEMUA JENIS` shows all six (AC-R22.08, AC-R24.07). The Total row sums every visible QTY column. Full column source mapping is in [06-data-model.md §6.8](06-data-model.md).

## 13.3 Request shape

```
GET /api/v1/reporting/{report}
  report = purchase-haulage | purchase-material | sale-material | sale-haulage | travel-allowance
  query:
    date_from  (date, required)   # inclusive; no bound relative to today
    date_to    (date, required)   # inclusive; date_to >= date_from; (date_to - date_from) <= 62d
    supplier_id[] | customer_id[] | driver_id[]   # multi-select, per report
    origin_id[] | destination_id[] | vehicle_category_id[] | material_id[]
    quantity_type (enum, optional) # sale-haulage only: loading | unloading | all (default all)
    page                          # limit is fixed server-side at 10
  -> 200 { data[], totals, visible_columns[], meta }

GET /api/v1/reporting/{report}/filter-options
    filter + parent filter values + q (tokenized) -> only child values valid under the cascade

GET /api/v1/reporting/{report}/export   # same filters; no pagination
  -> 200 application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
     Content-Disposition: attachment; filename="Rekapitulasi_<Page>_<YYYYMMDD>_<HHMM>.xlsx"
```

The exact endpoint contracts are in [../api-specs/08-reporting.md](../api-specs/08-reporting.md); this section fixes the inputs they must carry.

### Pagination and totals

Pagination and the Total row are computed by two separate queries that share the same `WHERE` (filters + `status = 'done'` + date window):

1. **Page query** returns the filtered rows for the current page: `ORDER BY order_date` (Tanggal ascending) with `LIMIT 10 OFFSET <n>`. Page size is fixed at 10 and is not client-adjustable.
2. **Totals query** runs `SUM(...)` over the full filtered set, no `LIMIT`, returning one row.

So the Total always reflects every filtered row, not just the visible page, and is rendered below the table. Consequences:

- The Total changes on a filter change, never on page navigation (AC-R02.06). `SUM` is order-independent.
- The server computes the Total; the client never sums client-side (it only holds one page of 10). The value is carried in the response `totals` field alongside `data` and `meta` (see [../api-specs/08-reporting.md §8.1](../api-specs/08-reporting.md)).
- Purchase/sale totals sum the QTY columns (and the financial sums `dpp`/`ppn`/`total`, which are `null` this phase). On sale-haulage the totals sum every visible Loading/Unloading/Selisih column. The Uang Jalan total sums `uang_jalan`, which is sourced today.
- Do not fetch all rows into the application to sum them; let the database aggregate. This keeps a wide (62-day) window cheap: the browser renders 10 rows, and the Total is a single aggregate scan over the `(status, order_date)` index.

## 13.4 Performance targets

| Metric                                                      | Target                  | Source                                                                      |
| ----------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------- |
| Report list query (one page of 10, filtered, 62-day window) | <= 500 ms for ~1 k rows | [08-non-functional-requirements.md §8.1](08-non-functional-requirements.md) |
| Report XLSX export (all pages, one sheet)                   | <= 5 s for ~1 k rows    | §8.1                                                                        |
| Filter-options query                                        | <= 300 ms               | §8.1 (same class as autocomplete miss)                                      |

Backed by the `ix_work_orders_status_order_date` index ([06-data-model.md §6.2](06-data-model.md)).

## 13.5 What reporting does NOT do

- **No writes.** Reporting never mutates a row; it owns no tables. Any mutation belongs to work-orders or master-data.
- **No financial computation.** It does not compute or store HARSAT/DPP/PPN/TOTAL for the purchase/sale reports; those arrive from the next-phase finance module. Until then the columns are `-`. (Uang Jalan's `UANG JALAN` is the latest redeemed `primary` voucher amount, or 0.)
- **No column sorting.** US-R31 carries no acceptance criteria; the table ships with a fixed Tanggal-ascending order and no sort control this phase.
- **No custom page size.** Fixed 10 rows per page.
- **No PDF export** this phase (Excel only; PDF pending re-confirmation).
- **No audit log on view.** Opening a report is not logged. Export **is** logged (see §13.1 Export audit) for security; viewing is not (grooming V2).

## 13.6 Cross-references

| Concern                     | Source                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| Read model + column sources | [06-data-model.md §6.8](06-data-model.md)                                                          |
| Module boundary + interface | [05-module-definitions.md §5.5](05-module-definitions.md)                                          |
| Role + sidebar              | [06-data-model.md §6.3, §6.4](06-data-model.md), [09-authentication.md §9.4](09-authentication.md) |
| Export authorization        | [07-security.md §7.3](07-security.md)                                                              |
| Performance targets         | [08-non-functional-requirements.md §8.1](08-non-functional-requirements.md)                        |
| Filter-order matrix         | `../business/acceptance-criteria-breakdown/mrtm-filter-order.md`                                   |
| Column-hide matrix          | `../business/acceptance-criteria-breakdown/mrtm-table-columns.md`                                  |
| Page design                 | `../business/textual-design-superadmin.md`                                                         |
| Acceptance criteria         | `../business/acceptance-criteria-breakdown/acceptance-criteria-sprint-5.md`                        |

## 13.7 Open follow-ups

1. **Finance module (next phase).** Supplies HARSAT, DPP, PPN, TOTAL for the four purchase/sale reports. Trigger: finance-module stories are groomed. Until then the columns stay `-`.
2. **Nama Pemasok source (E3) — resolved.** Pembelian Jasa Angkut sources `"Nama Pemasok"` from the external vehicle's supplier (`work_orders.vehicle -> vehicles.supplier_id -> suppliers.name`). Pembelian Material sources it from the **origin location** (`work_orders.origin_location_id -> locations.name`), since the material pickup point is the vendor. No new column is needed on either report.
3. **PDF export (E7).** Excel ships first; PDF is pending client re-confirmation. If confirmed it needs its own AC, card, and layout spec.
4. **Column sorting (US-R31).** US-R31 is listed as a title with no acceptance criteria, so sorting is deferred. If the client confirms it, it needs its own AC set and a performance decision on sorting joined columns.
