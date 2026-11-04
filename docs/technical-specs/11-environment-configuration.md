# 11. Environment Configuration

All environment variables are validated at application startup via Zod in `src/lib/config.ts`. The process exits with a clear error message if any required variable is missing or malformed. `.env` files are never committed.

## 11.1 Variables (App Machine)

```
# Server
PORT=3000

# Environment identity. Drives S3 prefix, log labels, feature gating.
APP_ENV=dev                     # one of: dev, test, prod

# External base URL the app is served at. Embedded in printed voucher/SPK QR
# redirect URLs. Must equal the nginx server_name, scheme included, no trailing
# slash. Falls back to http://localhost:3000 when unset (local dev only).
APP_URL=https://dev.terral.devoutsys.com

# Database (points to the DB machine's Nginx proxy)
DATABASE_URL=postgres://terral_user:<pw>@<db-host>:5432/terral

# Redis
REDIS_URL=redis://:<pw>@<db-host>:6379/0

# JWT (RS256)
JWT_PRIVATE_KEY=
JWT_PUBLIC_KEY=
JWT_ACCESS_EXPIRY=60m
JWT_REFRESH_EXPIRY=7d

# QR signing
QR_HMAC_SECRET=                 # at least 32 bytes, base64

# Health access key
HEALTH_ACCESS_KEY=

# Docs access key
DOCS_ACCESS_KEY=

# S3
S3_BUCKET=terral-shared
S3_BUCKET_PREFIX=dev/            # dev/, test/, or prod/
S3_REGION=ap-southeast-1
S3_ACCESS_KEY=
S3_SECRET_KEY=

# Upload limit
MAX_ATTACHMENT_SIZE_MB=10

# Rate limits
RATE_LIMIT_DEFAULT_RPM=120
RATE_LIMIT_AUTOCOMPLETE_RPM=300
RATE_LIMIT_LOGIN_IP_PER_15M=10
RATE_LIMIT_LOGIN_USERNAME_PER_15M=5
```

`NODE_ENV` is not used by Terral. Next.js sets it automatically during `next dev` and `next build`, so Terral code should not key behavior off it. Use `APP_ENV` instead.

## 11.2 Env-Specific Values

| Variable           | Dev                                | Test                                | Prod                         |
| ------------------ | ---------------------------------- | ----------------------------------- | ---------------------------- |
| `APP_ENV`          | `dev`                              | `test`                              | `prod`                       |
| `APP_URL`          | `https://dev.terral.devoutsys.com` | `https://test.terral.devoutsys.com` | TBD                          |
| `S3_BUCKET_PREFIX` | `dev/`                             | `test/`                             | `prod/`                      |
| `DATABASE_URL`     | `postgres://.../terral_dev`        | `postgres://.../terral_test`        | `postgres://.../terral_prod` |
| Public URL         | `https://dev.terral.devoutsys.com` | `https://test.terral.devoutsys.com` | TBD                          |

`.env.example` at the repo root ships with the full variable list and empty values.

## 11.3 Variables (DB Machine)

The DB machine runs the matching environment-specific Compose file with Postgres and Redis.

| Environment | DB compose file                     | `POSTGRES_DB` | Volumes                                       |
| ----------- | ----------------------------------- | ------------- | --------------------------------------------- |
| Dev         | `deploy/dev/docker-compose.db.yml`  | `terral_dev`  | `terral_dev_pgdata`, `terral_dev_redisdata`   |
| Test        | `deploy/test/docker-compose.db.yml` | `terral_test` | `terral_test_pgdata`, `terral_test_redisdata` |
| Prod        | `deploy/prod/docker-compose.db.yml` | `terral_prod` | `terral_pgdata`, `terral_redisdata`           |

Its `.env`:

```
POSTGRES_DB=terral_dev      # terral_test or terral_prod in other environments
POSTGRES_USER=terral_user
POSTGRES_PASSWORD=<strong-random>
REDIS_PASSWORD=<strong-random>
```

Nginx on the DB machine listens on `5432` and `6379`, stream-proxies to the containers, and restricts `allow` to the matching app machine's private IP.

## 11.4 Validation Schema (`src/lib/config.ts` excerpt)

```typescript
import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  APP_ENV: z.enum(["dev", "test", "prod"]),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  JWT_PRIVATE_KEY: z.string().min(1),
  JWT_PUBLIC_KEY: z.string().min(1),
  JWT_ACCESS_EXPIRY: z.string().default("60m"),
  JWT_REFRESH_EXPIRY: z.string().default("7d"),
  QR_HMAC_SECRET: z.string().min(32, "QR_HMAC_SECRET must be at least 32 chars"),
  S3_BUCKET: z.string().min(1),
  S3_BUCKET_PREFIX: z.string().regex(/^(dev|test|prod)\/$/),
  S3_REGION: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  HEALTH_ACCESS_KEY: z.string().min(1),
  DOCS_ACCESS_KEY: z.string().min(1),
  MAX_ATTACHMENT_SIZE_MB: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_DEFAULT_RPM: z.coerce.number().int().positive().default(120),
  RATE_LIMIT_AUTOCOMPLETE_RPM: z.coerce.number().int().positive().default(300),
  RATE_LIMIT_LOGIN_IP_PER_15M: z.coerce.number().int().positive().default(10),
  RATE_LIMIT_LOGIN_USERNAME_PER_15M: z.coerce.number().int().positive().default(5),
});

export type Config = z.infer<typeof EnvSchema>;

const parsed = EnvSchema.safeParse(Bun.env);
if (!parsed.success) {
  console.error("Invalid environment variables:");
  console.error(JSON.stringify(parsed.error.flatten().fieldErrors, null, 2));
  process.exit(1);
}
export const config: Config = parsed.data;
```

Rules:

- Never access `Bun.env` or `process.env` directly in application code. Always go through `config`.
- Exceptions: `drizzle.config.ts` and `scripts/*.ts` run outside the app process and may read `Bun.env` directly.
