# 06. Storage

The Storage service wraps S3 via `Bun.s3`. In Phase 1 the primary caller is the Work Order attachments flow.

## POST /storage/upload

Upload a single file. Returns the stored key and a presigned download URL.

- Access: `fieldman_2`, `super_admin`

Form fields (multipart):

| Field     | Type   | Required | Description                                                        |
| --------- | ------ | -------- | ------------------------------------------------------------------ |
| `file`    | file   | Yes      | Binary. Max 10 MB (configurable via `MAX_ATTACHMENT_SIZE_MB`).     |
| `path`    | string | Yes      | Logical path under the env prefix (e.g. `work-orders/260110-0017/`). |
| `scope`   | string | Yes      | Module name for audit: `work_orders`, `documents`, `audit`.        |

Server behavior:

1. Sniff MIME type from the file bytes. Reject disallowed types.
2. Allowed types in Phase 1: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`.
3. Generate a content-addressed key: `<env_prefix>/<path>/<sha1>.<ext>`.
4. Upload via `Bun.s3.write(key, buffer, { bucket, acl: 'private' })`.
5. Issue a presigned GET URL with 5-minute TTL.

Response 201:

```json
{
  "success": true,
  "data": {
    "key": "prod/work-orders/260110-0017/f1a0c2b1...pdf",
    "mime_type": "application/pdf",
    "size_bytes": 2048576,
    "download_url": "<presigned>",
    "expires_at": "2026-01-11T16:20:00+07:00"
  }
}
```

Errors:

| Code                | HTTP | Condition                    |
| ------------------- | ---- | ---------------------------- |
| `VALIDATION_ERROR`  | 400  | Missing `file`, `path`, `scope` |
| `FORBIDDEN`         | 403  | Role not allowed             |
| `UNSUPPORTED_TYPE`  | 415  | MIME rejected                |
| `FILE_TOO_LARGE`    | 413  | Exceeds configured limit     |

## GET /storage/:key/presigned

Issue a fresh presigned download URL for an existing S3 object. Used when a previous presigned URL has expired.

- Access: Caller must be authorized to read the object (enforced in the handler by matching the key against the caller's role and work-order membership).

Path parameter: `key` is URL-encoded.

Response 200:

```json
{
  "success": true,
  "data": { "download_url": "<presigned>", "expires_at": "2026-01-11T16:25:00+07:00" }
}
```

Errors:

| Code        | HTTP | Condition                                |
| ----------- | ---- | ---------------------------------------- |
| `FORBIDDEN` | 403  | Caller not allowed to access the key     |
| `NOT_FOUND` | 404  | Key does not exist in the bucket         |
