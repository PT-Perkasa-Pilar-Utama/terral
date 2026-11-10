# 08. System (Health)

Aggregate and per-dependency health endpoints. Accessible via `HEALTH_ACCESS_KEY` (via header `X-Health-Access-Key` or query param `access_key`) or via JWT authentication restricted to `super_admin` role. Target p99 under 50 ms for simple probes.

## GET /health

Aggregate. Returns overall `status = "ok"` or `status = "degraded"` plus every component's status in the body. `200` when ok, `503` when degraded.

- Access: Restricted (`HEALTH_ACCESS_KEY` or `super_admin` JWT)

Response 200:

```json
{
  "success": true,
  "data": {
    "status": "ok",
    "app_env": "prod",
    "version": "1.0.0",
    "time": "2026-01-11T16:25:00+07:00",
    "dependencies": {
      "db": "connected",
      "redis": "connected",
      "s3": "reachable"
    },
    "services": {
      "auth": "ok",
      "work_orders": "ok",
      "audit": "ok",
      "storage": "ok",
      "documents": "ok",
      "master_data": "ok",
      "health": "ok"
    }
  }
}
```

Response 503: same shape, `status = "degraded"`, failing fields marked `unreachable` or `error`.

## GET /health/db

Checks `SELECT 1` completes within 200 ms.

Response 200:

```json
{ "success": true, "data": { "status": "connected", "latency_ms": 5 } }
```

Response 503:

```json
{ "success": false, "error": { "code": "DB_UNREACHABLE", "message": "Postgres unreachable" } }
```

## GET /health/redis

Runs `PING`. Expects `PONG` within 200 ms.

Response 200:

```json
{ "success": true, "data": { "status": "connected", "latency_ms": 2 } }
```

## GET /health/s3

Runs a `HeadBucket` (or `ListObjects` with `MaxKeys=1`) on the configured bucket + prefix.

Response 200:

```json
{ "success": true, "data": { "status": "reachable", "bucket": "terral-shared", "prefix": "prod/" } }
```

## GET /health/services

Per-module status. Each module in `src/modules/` exposes a `probe()` that the aggregator calls. The probe is a cheap read-only operation (count of recent rows, a simple query against the module's primary table, etc.) that fails fast.

Response 200:

```json
{
  "success": true,
  "data": {
    "auth": { "status": "ok" },
    "work_orders": { "status": "ok" },
    "audit": { "status": "ok" },
    "storage": { "status": "ok" },
    "documents": { "status": "ok" },
    "master_data": { "status": "ok" },
    "health": { "status": "ok" }
  }
}
```

Degraded shape:

```json
{
  "success": true,
  "data": {
    "auth": { "status": "ok" },
    "work_orders": { "status": "degraded", "reason": "slow_query" },
    "...": "..."
  }
}
```

Uptime monitors point at `/health`. Operators use `/health/db`, `/health/redis`, `/health/s3`, and `/health/services` to pinpoint which component is in trouble. Docker's `healthcheck:` directive points at `/health`.
