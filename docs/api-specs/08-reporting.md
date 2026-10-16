# 08. Reporting

Read-only reports over `done` SPKs. Super Admin only. Backs the five Sprint 5 report pages (US-R01–US-R30, plus sort US-R31 and export US-R32). The behaviour (cascading filters, 62-day window, column auto-hide, Total recompute, export shape) is specified once in [../technical-specs/13-reporting-strategy.md](../technical-specs/13-reporting-strategy.md); the read model and column sources are in [../technical-specs/06-data-model.md §6.8](../technical-specs/06-data-model.md). This file is the wire contract only.

The `{report}` path segment is an enum with five values; one operation shape serves all of them:

| `{report}`          | Page (UI label)                        | US         |
| ------------------- | -------------------------------------- | ---------- |
| `purchase-haulage`  | `"Rekapitulasi Pembelian Jasa Angkut"` | US-R01–R06 |
| `purchase-material` | `"Rekapitulasi Pembelian Material"`    | US-R07–R12 |
| `sale-material`     | `"Rekapitulasi Penjualan Material"`    | US-R13–R18 |
| `sale-haulage`      | `"Rekapitulasi Penjualan Jasa Angkut"` | US-R19–R24 |
| `travel-allowance`  | `"Rekapitulasi Uang Jalan"`            | US-R25–R30 |

The sidebar menu group is still `"Reporting"`; only the page/submenu labels read `"Rekapitulasi ..."`. The backend module stays `reporting`.

> Financial fields (`harsat`, `dpp`, `ppn`, `total`) are returned as `null` this phase for the four purchase/sale reports and rendered `-` in the UI (AC-R01.06, AC-R07.05, AC-R13.05, AC-R19.06, AC-R25.05). A next-phase finance module supplies them. See [../technical-specs/01-overview.md §1.5](../technical-specs/01-overview.md). `pph_21_23` was removed in the v2 requirements and is no longer a column.

> The `travel-allowance` report is the exception: it has no purchase/sale financial columns. Its `uang_jalan` column is `work_orders.travel_allowance_amount`, which exists today, so this report carries real values now.

> Label note: the reporting filter is labeled `"Kategori Kendaraan"` and holds the **vehicle category** (e.g. `"DT TRONTON"`), resolved via `work_orders.vehicle_id -> vehicles.vehicle_category_id`; param `vehicle_category_id`. The report uses this label to avoid colliding with the SPK form's `"Jenis Kendaraan"` field (`work_orders.vehicle_type`, `internal`/`external`). `travel-allowance` shows `kategori_kendaraan` as a visible column. (The BA sheet still writes "Jenis Kendaraan" in the reporting ACs; label renamed per TL decision, BA to reconcile.)

## 8.1 GET /reporting/{report}

List one page of report rows for the selected report, scoped to `status = 'done'` and the date window, with recomputed Totals and the post-auto-hide visible-column set.

- Access: `super_admin` ([01-conventions.md](01-conventions.md) Role Reference).
- Purpose: render a report table after the user sets filters (US-R01/R07/R13/R19/R25, US-R02/R08/R14/R20/R26).

Query parameters:

| Param                 | Type   | Required | Notes                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------- | ------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `date_from`           | date   | Yes      | Inclusive (`YYYY-MM-DD`). Maps to `work_orders.order_date` (Tanggal SPK). Must be `>= today - 62d`.                                                                                                                                                                                                                                                                   |
| `date_to`             | date   | Yes      | Inclusive. `date_to >= date_from` and `date_to - date_from <= 62` days. Default window: 1st of month to today.                                                                                                                                                                                                                                                        |
| `supplier_id`         | uuid[] | No       | `purchase-haulage`, `purchase-material`. `"Nama Pemasok"` options from the Pemasok (suppliers) master; per-SPK supplier resolves via the SPK vehicle (`vehicles.supplier_id`, external). Agreed interim, no new column (grooming E3).                                                                                                                                 |
| `customer_id`         | uuid[] | No       | `sale-material`, `sale-haulage`. `"Nama Pelanggan"`.                                                                                                                                                                                                                                                                                                                  |
| `driver_id`           | uuid[] | No       | `travel-allowance` only. `"Nama Sopir"`.                                                                                                                                                                                                                                                                                                                              |
| `origin_id`           | uuid[] | No       | `purchase-haulage`, `sale-haulage`, `travel-allowance`. `"Lokasi Asal"`.                                                                                                                                                                                                                                                                                              |
| `destination_id`      | uuid[] | No       | Same reports as `origin_id`. `"Lokasi Tujuan"`. Cascades after `origin_id` where applicable.                                                                                                                                                                                                                                                                          |
| `vehicle_category_id` | uuid[] | No       | `purchase-haulage`, `sale-material`, `sale-haulage`, `travel-allowance`. The `"Kategori Kendaraan"` filter.                                                                                                                                                                                                                                                           |
| `material_id`         | uuid[] | No       | `purchase-material`, `sale-material`. `"Nama Material"`.                                                                                                                                                                                                                                                                                                              |
| `sort`                | string | No       | One of the **non-relational** sortable columns for the report: `tanggal`, `no_do_bds`, `no_sj_bds`, `qty_ton`, `qty_m3`, `uang_jalan` (and `harsat`/`dpp`/`ppn`/`total` once sourced). Default `tanggal`. Relational columns (`nama_pemasok`, `nama_pelanggan`, `nama_sopir`, `nama_material`, `asal`, `tujuan`, `kategori_kendaraan`, `nopol`) are **not** sortable. |
| `order`               | string | No       | `asc` or `desc`. Default `asc`.                                                                                                                                                                                                                                                                                                                                       |
| `page`                | int    | No       | Default `1`.                                                                                                                                                                                                                                                                                                                                                          |
| `limit`               | —      | —        | Not client-adjustable. Page size is fixed at **10** rows (grooming T6).                                                                                                                                                                                                                                                                                               |

Default row order is `order_date` ascending (oldest first). The client may re-sort via `sort`/`order`, limited to the non-relational columns above (US-R31; sorting a relational/joined column is rejected with `VALIDATION_ERROR`).

Behavior:

1. Validate the date window (`VALIDATION_ERROR` on a bad range, see Errors).
2. Query `work_orders` where `status = 'done'` and `order_date` in `[date_from, date_to]`, applying any supplied filters. For `purchase-haulage`, additionally restrict to external-vehicle SPKs only (grooming E4). Each filter value list is an OR within the field. Filters are cascading: a child filter is only honored when its parent is set, and its option list is rescoped to the parent ([../technical-specs/13-reporting-strategy.md §13.1](../technical-specs/13-reporting-strategy.md)). Apply `sort`/`order` (validated against the non-relational whitelist) with `order_date` as the tiebreaker.
3. Join master data for display names and `work_order_volumes` for QTY. Purchase/sale financial columns are emitted `null`; `travel-allowance` emits the real `uang_jalan` from `work_orders.travel_allowance_amount`.
4. Compute `visible_columns` by the auto-hide rule: a filter resolving to exactly one value hides its matching column (`NAMA PEMASOK`, `ASAL`, `TUJUAN`, `NAMA PELANGGAN`, `NAMA MATERIAL`); `NOPOL` never hides ([mrtm-table-columns.md](../business/acceptance-criteria-breakdown/mrtm-table-columns.md)).
5. Compute `totals` over the full filtered set (not just the page). Purchase/sale: `qty_ton`, `qty_m3`, `dpp`, `ppn`, `total` (financials `null`). `travel-allowance`: `uang_jalan`. See [../technical-specs/13-reporting-strategy.md §13.3](../technical-specs/13-reporting-strategy.md) for the pagination-plus-SUM contract.

Response 200 (`purchase-haulage` example):

```json
{
  "success": true,
  "data": [
    {
      "no": 1,
      "tanggal": "2026-10-02",
      "nama_pemasok": "TARABATUH MANUNGGAL, PT",
      "asal": "BMI",
      "tujuan": "PBI A",
      "no_sj_bds": "2600018",
      "nopol": "B 9123 XYZ",
      "nama_material": "PASIR",
      "qty_ton": "35.000",
      "qty_m3": "25.000",
      "harsat": null,
      "dpp": null,
      "ppn": null,
      "total": null
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 900 },
  "totals": {
    "qty_ton": "31500.000",
    "qty_m3": "22500.000",
    "dpp": null,
    "ppn": null,
    "total": null
  },
  "visible_columns": [
    "no",
    "tanggal",
    "nama_pemasok",
    "asal",
    "tujuan",
    "no_sj_bds",
    "nopol",
    "nama_material",
    "qty_ton",
    "qty_m3",
    "harsat",
    "dpp",
    "ppn",
    "total"
  ]
}
```

Column set per report (keys present in each row):

- `purchase-haulage`: `nama_pemasok`, `asal`, `tujuan`, `no_sj_bds`, `nopol`, `nama_material`, QTY, financials.
- `purchase-material`: `nama_pemasok`, `no_do_bds`, `no_sj_bds`, `nopol`, `nama_material`, QTY, financials.
- `sale-material`: `nama_pelanggan`, `no_sj_bds`, `nopol`, `nama_material`, QTY, financials.
- `sale-haulage`: `nama_pelanggan`, `asal`, `tujuan`, `no_sj_bds`, `nopol`, `nama_material`, QTY, financials.
- `travel-allowance`: `nama_sopir`, `nopol`, `kategori_kendaraan`, `no_sj_bds`, `nama_material`, `asal`, `tujuan`, `uang_jalan` (no QTY, no purchase/sale financials).

An empty result returns `200` with `data: []` and `null`/zeroed totals; the UI shows `"Data tidak ditemukan"` (AC-R03.06). This is not an error.

Errors:

| Code               | HTTP | Condition                                                                                                                                                                                                                                     |
| ------------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | `date_to < date_from` (message `"Tanggal akhir tidak boleh lebih awal dari tanggal awal"`, AC-R03.05); span `> 62` days; `date_from < today - 62d`; unknown `{report}`; malformed filter; `sort` not in the report's non-relational whitelist |
| `FORBIDDEN`        | 403  | Caller is not `super_admin`                                                                                                                                                                                                                   |

Traceability: US-R01/R02/R07/R08/R13/R14/R19/R20/R25/R26; AC-R01.02–R01.06, AC-R02.\*, AC-R03.\*; column rules AC-R05.01/R11.01/R17.01/R23.01/R29.01.

## 8.2 GET /reporting/{report}/filter-options

Return the valid values for one filter dropdown under the current cascade, so a child filter only offers values that actually occur under the already-selected ancestor filters (AC-R04.\*, R10.\*, R16.\*, R22.\*, R28.\*).

**When the client calls it:** lazily, when a dropdown is opened, and again whenever any ancestor filter changes (an ancestor change also resets this filter and its descendants, AC-R04.01–R04.03). It is not part of the list response.

**Enabled / disabled rule:** a filter is enabled only when every filter earlier in this report's cascade order ([../technical-specs/13-reporting-strategy.md §13.2](../technical-specs/13-reporting-strategy.md); authoritative per-combination truth in [mrtm-filter-order.md](../business/acceptance-criteria-breakdown/mrtm-filter-order.md)) already holds a value. If a required ancestor is unset, the endpoint returns `data: []` and the dropdown renders disabled (AC-R04.04, AC-R04.05). The first filter after Tanggal is always enabled because the date window is always set.

- Access: `super_admin`.
- Search reuses the project tokenized search (per-word AND, case-insensitive). See the UAT card BE-CR-04; if that utility has not landed yet, implement the same behaviour and consolidate later.

Query parameters:

| Param           | Type   | Required | Notes                                                                                                                                                                                                                                    |
| --------------- | ------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `filter`        | string | Yes      | Which dropdown: `supplier` \| `customer` \| `driver` \| `origin` \| `destination` \| `vehicle_category` \| `material`. Must be a filter that exists on `{report}`.                                                                       |
| `date_from`     | date   | Yes      | Same window as the list; options scoped to `done` SPKs in range.                                                                                                                                                                         |
| `date_to`       | date   | Yes      |                                                                                                                                                                                                                                          |
| ancestor values | uuid[] | No       | The currently-selected values of every filter earlier in this report's cascade order (e.g. for `destination` on `purchase-haulage`: `supplier_id[]` and `origin_id[]`). Returned options are scoped to all of them plus the date window. |
| `q`             | string | No       | Partial, case-insensitive match (AC-R06.06). Space-separated terms are ANDed, each matched as a substring.                                                                                                                               |

The per-report cascade order (which filter gates which) is fixed in [../technical-specs/13-reporting-strategy.md §13.2](../technical-specs/13-reporting-strategy.md); this endpoint does not redefine it. Filters that are independent of the chain on a given report (e.g. Kategori Kendaraan only narrows NOPOL on `purchase-haulage`) follow the same matrix.

Response 200:

```json
{
  "success": true,
  "data": [{ "id": "uuid", "name": "TARABATUH MANUNGGAL, PT" }],
  "meta": { "total": 1 }
}
```

A filter requested before its required ancestor is set returns `data: []` (the dropdown renders disabled, AC-R04.04, AC-R04.05).

Errors:

| Code               | HTTP | Condition                                         |
| ------------------ | ---- | ------------------------------------------------- |
| `VALIDATION_ERROR` | 400  | Unknown `{report}` / `filter`, or bad date window |
| `FORBIDDEN`        | 403  | Caller is not `super_admin`                       |

Traceability: US-R04/R06/R10/R12/R16/R18/R22/R24/R28/R30; AC-R04.\*, AC-R06.\*.

## 8.3 GET /reporting/{report}/export

Export the current report (all pages, one sheet) as an XLSX file.

- Access: `super_admin` (AC-R32.\*).
- Query parameters: identical filter set to [§8.1](#81-get-reportingreport) (`date_from`, `date_to`, and the per-report filters). No `page` / `limit`: every matching row is included.

Behavior:

1. Validate the window as in §8.1.
2. Fetch all matching rows and render the XLSX, reusing the Audit module's ExcelJS writer (same binary-stream pattern as [05-audit.md `POST /audit/export`](05-audit.md); see [../technical-specs/05-module-definitions.md §5.5](../technical-specs/05-module-definitions.md)).
3. The workbook carries two title rows (`"PT. BANGUN DJAJA SENTOSA"` and the report name in caps, e.g. `"REKAPITULASI PEMBELIAN JASA ANGKUT"`), then one header line per active filter (e.g. `"Tanggal : Semua"`, `"Nama Pemasok : PT X"`), then the table, then the Total row (AC-R32.02–R32.04). All report pages are merged into a single sheet (AC-R32.07).
4. Write an audit log entry `module = reporting`, `action = report_export` capturing the report type and the applied filters, in the same `db.transaction()` as the fetch (security: every data export is traced). Same pattern as `audit_export`.

Response 200: the XLSX is streamed as a binary attachment; no JSON envelope, no S3 round-trip.

```
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="Rekapitulasi_<Page>_<YYYYMMDD>_<HHMM>.xlsx"
```

The filename uses underscores between the report name, date, and time (spaces in the page name become underscores too), e.g. `Rekapitulasi_Penjualan_Material_20261026_1500.xlsx`, with the current `Asia/Jakarta` date and time (AC-R32.02; grooming T9). The BA sheet still shows a space-separated example; underscore is the agreed form pending the AC update.

Errors:

| Code               | HTTP | Condition                                                    |
| ------------------ | ---- | ------------------------------------------------------------ |
| `VALIDATION_ERROR` | 400  | Bad date window or unknown `{report}` / filter               |
| `FORBIDDEN`        | 403  | Caller is not `super_admin`                                  |
| `RATE_LIMITED`     | 429  | More than 5 exports per minute per user (as `/audit/export`) |

The export button is disabled client-side until the table has finished loading (AC-R32.01); the server does not special-case a not-yet-loaded state.

Traceability: US-R32, AC-R32.01–R32.07.
