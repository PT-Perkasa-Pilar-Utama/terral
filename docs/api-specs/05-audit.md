# 05. Audit

## GET /audit

List audit log entries. Backs the Audit Trail page (AC-14.01, AC-14.02, AC-14.03).

- Access: `super_admin`

Query parameters:

| Param       | Type   | Description                                                                                                                                                                      |
| ----------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `module`    | string | `work_orders`, `master_data`, `auth`, `storage`, `documents`. Defaults to all.                                                                                                   |
| `action`    | string | `create`, `update`, `delete`, `submit`, `process`, `reprint_voucher`, `redeem_voucher`, `add_additional_allowance`, `audit_export`, `import`, `login`, `logout`, `force_logout`. |
| `record_id` | string | Exact match on `entity_id` (UUID) or on related `work_order_number` / `display_number`.                                                                                          |
| `date_from` | date   | Inclusive (`YYYY-MM-DD`)                                                                                                                                                         |
| `date_to`   | date   | Inclusive (`YYYY-MM-DD`)                                                                                                                                                         |
| `user_id`   | uuid   | Filter by actor                                                                                                                                                                  |
| `page`      | int    | Default `1`                                                                                                                                                                      |
| `limit`     | int    | Default `20`, max `100`                                                                                                                                                          |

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
  "meta": { "page": 1, "total": 128, "limit": 20 }
}
```

Notes:

- `field_changed` is the English column name. `field_label` is the Bahasa Indonesia UI label (e.g. `"Nama Sopir"` maps to `driver_id`). The UI renders `field_label`.
- `record_label` is `display_number` when set, otherwise `work_order_number` for work orders, or the `code`/`name` for master-data entities.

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
