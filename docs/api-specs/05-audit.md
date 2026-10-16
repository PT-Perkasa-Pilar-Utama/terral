# 05. Audit

## GET /audit

List audit log entries. Backs the Audit Trail page (AC-14.01, AC-14.02, AC-14.03).

- Access: `super_admin`

Query parameters:

| Param       | Type   | Description                                                                                                                                                                                       |
| ----------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `module`    | string | `work_orders`, `master_data`, `auth`, `storage`, `documents`, `reporting`. Defaults to all.                                                                                                       |
| `action`    | string | `create`, `update`, `delete`, `submit`, `process`, `reprint_voucher`, `redeem_voucher`, `add_additional_allowance`, `audit_export`, `report_export`, `import`, `login`, `logout`, `force_logout`. |
| `record_id` | string | Exact match on `entity_id` (UUID) or on related `work_order_number` / `display_number`.                                                                                                           |
| `date_from` | date   | Inclusive (`YYYY-MM-DD`)                                                                                                                                                                          |
| `date_to`   | date   | Inclusive (`YYYY-MM-DD`)                                                                                                                                                                          |
| `user_id`   | uuid   | Filter by actor                                                                                                                                                                                   |
| `page`      | int    | Default `1`                                                                                                                                                                                       |
| `limit`     | int    | Default `10`, max `100`                                                                                                                                                                           |

Response 200:

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "module": "work_orders",
      "entity_type": "work_order",
      "entity_id": "uuid",
      "record_label": "TM.INT.260110-0017",
      "action": "update",
      "field_changed": "driver_id",
      "field_label": "Nama Sopir",
      "old_value": "Yanto",
      "new_value": "Yusuf",
      "user": { "id": "uuid", "name": "Yanto", "username": "yanto" },
      "ip_address": "192.168.1.1",
      "created_at": "2025-12-04T09:15:00+07:00"
    }
  ],
  "meta": { "page": 1, "total": 128, "limit": 10 }
}
```

Notes:

- `field_changed` is the English column name. `field_label` is the Bahasa Indonesia UI label (e.g. `"Nama Sopir"` maps to `driver_id`). The UI renders `field_label`.
- `record_label` is `display_number` when set, otherwise `work_order_number` for work orders, or the `code`/`name` for master-data entities.

## GET /audit/record-options

Autocomplete source for the Edit History "Record ID" filter dropdown (AC-14.02). Returns distinct SPK records that have at least one `update` audit entry, so the dropdown only offers records the user can actually filter to under the default 'update' view.

- Access: `super_admin`
- Scope: work orders only (`module = work_orders`, `entity_type = work_order`, `action = update`). Master-data audit rows are not offered here.

Query parameters:

| Param   | Type   | Default | Description                                                                                      |
| ------- | ------ | ------- | ------------------------------------------------------------------------------------------------ |
| `q`     | string | `""`    | Partial, case-insensitive match on `work_order_number` / `display_number`. Drives the typeahead. |
| `limit` | int    | `20`    | Max `50`. No `page`; the dropdown narrows via `q` rather than paging.                            |

Response 200:

```json
{
  "success": true,
  "data": [
    {
      "record_id": "TM.INT.260110-0017",
      "work_order_number": "260110-0017",
      "display_number": "TM.INT.260110-0017",
      "change_count": 4,
      "last_changed_at": "2025-12-04T09:15:00+07:00"
    }
  ],
  "meta": { "limit": 20, "total": 1 }
}
```

Notes:

- `record_id` is the SPK number string — `display_number` when set, otherwise `work_order_number`, the same labeling rule as `GET /audit`. It is both what the dropdown renders and what the UI submits back as the `record_id` query parameter of `GET /audit` (which matches it against `work_order_number` / `display_number`).
- `display_number` is `null` until the work order reaches `done`; records still in `ongoing` / `ready_to_process` appear under their `work_order_number`.
- `change_count` counts audit rows for the record; `last_changed_at` is the newest entry. Results are ordered by `last_changed_at` descending.
- `total` is the count of distinct matching records (after `q`), capped at `limit`; it is the number of rows returned, not a page total.

## POST /audit/export

Export filtered audit rows as an XLSX file. Writes an audit entry for the export itself.

- Access: `super_admin`
- Request body: same filter fields as `GET /audit` (`module`, `action`, `record_id`, `date_from`, `date_to`, `user_id`), plus optional `include_raw` boolean (default `false`).

```json
{
  "module": "work_orders",
  "record_id": "TM.INT.260110-0017",
  "date_from": "2025-12-01",
  "date_to": "2025-12-31",
  "include_raw": false
}
```

Response 200: the XLSX workbook is streamed directly as a binary attachment. There is no JSON envelope and no S3 round-trip.

```
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename=audit-trail-<YYYY-MM-DD>.xlsx
X-Row-Count: 128
```

The `<YYYY-MM-DD>` in the filename is the current date in the `Asia/Jakarta` timezone. `X-Row-Count` is the number of audit rows in the workbook.

Worksheet columns (headers in Bahasa Indonesia): `Tanggal & Waktu`, `Pengguna`, `Modul`, `Aksi`, `Record`, `Kolom`, `Nilai Lama`, `Nilai Baru`, `Alamat IP`. When `include_raw = true`, two extra columns are appended: `Data Sebelum (Raw)` and `Data Sesudah (Raw)` (JSON-stringified `before_state` / `after_state`).

Server behavior:

1. Fetch the filtered rows and render the XLSX workbook (ExcelJS).
2. Write an audit log entry `action = audit_export`, capturing the applied filters and the `include_raw` flag, in the same `db.transaction()` as the fetch.
3. Stream the workbook buffer back to the caller.

Errors:

| Code               | HTTP | Condition                               |
| ------------------ | ---- | --------------------------------------- |
| `VALIDATION_ERROR` | 400  | Malformed date range or unknown filter  |
| `RATE_LIMITED`     | 429  | More than 5 exports per minute per user |
