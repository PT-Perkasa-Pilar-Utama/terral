# 05. Audit

## GET /audit

List audit log entries. Backs the Audit Trail page (AC-14.01, AC-14.02, AC-14.03).

- Access: `super_admin`

Query parameters:

| Param       | Type   | Description                                                                                                                                   |
| ----------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `module`    | string | `work_orders`, `master_data`, `auth`, `storage`, `documents`. Defaults to all.                                                                |
| `action`    | string | `create`, `update`, `delete`, `submit`, `process`, `reprint_voucher`, `redeem_voucher`, `add_additional_allowance`, `audit_export`, `import`. |
| `record_id` | string | Exact match on `entity_id` (UUID) or on related `work_order_number` / `display_number`.                                                       |
| `date_from` | date   | Inclusive (`YYYY-MM-DD`)                                                                                                                      |
| `date_to`   | date   | Inclusive (`YYYY-MM-DD`)                                                                                                                      |
| `user_id`   | uuid   | Filter by actor                                                                                                                               |
| `page`      | int    | Default `1`                                                                                                                                   |
| `limit`     | int    | Default `20`, max `100`                                                                                                                       |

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

Export filtered audit rows as XLSX. Writes an audit entry for the export itself.

- Access: `super_admin`
- Request body: same filter fields as `GET /audit`, plus optional `include_raw` boolean.

```json
{
  "module": "work_orders",
  "record_id": "TM.INT.260110-0017",
  "date_from": "2025-12-01",
  "date_to": "2025-12-31",
  "include_raw": false
}
```

Response 200:

```json
{
  "success": true,
  "data": {
    "export_id": "uuid",
    "download_url": "<presigned>",
    "expires_at": "2026-01-11T10:05:00+07:00",
    "row_count": 128
  }
}
```

Server behavior:

1. Render the XLSX with column headers in Bahasa Indonesia, cell values in English (same code values stored in DB).
2. Upload to S3 at `<env>/exports/audit/<YYYY-MM-DD>-<hash>.xlsx`.
3. Issue a presigned URL (TTL 5 minutes).
4. Write audit log entry `action = audit_export`.

Errors:

| Code               | HTTP | Condition                               |
| ------------------ | ---- | --------------------------------------- |
| `VALIDATION_ERROR` | 400  | Malformed date range or unknown filter  |
| `RATE_LIMITED`     | 429  | More than 5 exports per minute per user |
