# Deployment Plan

## Terral: Logistic Mine App

**Version:** 1.1.0  
**Date:** 2026-05-13  
**Author:** Tech Lead  
**Status:** Active

---

## Table of Contents

1. [Environments](#1-environments)
2. [Infrastructure Overview](#2-infrastructure-overview)
3. [Branch and Deploy Policy](#3-branch-and-deploy-policy)
4. [Initial Deployment (per environment)](#4-initial-deployment-per-environment)
5. [Updating to a New Release](#5-updating-to-a-new-release)
6. [Rollback](#6-rollback)
7. [Database Operations](#7-database-operations)
8. [Disaster Recovery](#8-disaster-recovery)

---

## 1. Environments

| Environment | Purpose                  | Branch | URL                                 | Who deploys                   |
| ----------- | ------------------------ | ------ | ----------------------------------- | ----------------------------- |
| Development | Shared internal dev test | `dev`  | `https://dev.terral.devoutsys.com`  | Tech Lead (auto or one click) |
| Test        | QA sprint review         | `test` | `https://test.terral.devoutsys.com` | Tech Lead (manual dispatch)   |
| Production  | Live system              | `main` | TBD (to be assigned before cutover) | Tech Lead (release tag)       |

Local development runs on the developer's laptop with `docker compose up db redis -d` + `bun run dev` at `http://localhost:3000`.

## 2. Infrastructure Overview

Each environment is two Ubuntu VMs: `<env>-app` and `<env>-db`. Both run Docker, Docker Compose plugin, and Nginx from apt.

```
<env>-app                                <env>-db
+-----------------------+                +--------------------------+
| Nginx (TLS, proxy)    |                | Nginx (stream, ip allow) |
|  443 -> :3000         |                |  5432 -> postgres        |
|                       |                |  6379 -> redis           |
| Docker                |   TCP 5432 / 6379 |                         |
|  + Next.js container  +<-------------->+  Docker                   |
|    reads env from .env|                |   + postgres container    |
|    serves UI + /api/v1|                |   + redis container       |
+-----------------------+                +--------------------------+
             |                                      |
             +-------> AWS S3 (shared bucket, prefix <env>/) <------+
```

Key points:

- Only the app machine holds the Next.js container.
- The DB machine hosts both Postgres and Redis, behind Nginx's `stream` module with an IP allowlist.
- S3 is shared; environments write under their own prefix.
- The container image is `ghcr.io/pt-perkasa-pilar-utama/terral`.

## 3. Branch and Deploy Policy

| Event                        | CI run | Image build trigger              | Deploy behavior                                                                         |
| ---------------------------- | ------ | -------------------------------- | --------------------------------------------------------------------------------------- |
| PR opened against `dev`      | Yes    | No image built                   | No deploy                                                                               |
| Push or merge to any branch  | Yes    | No image built                   | No deploy                                                                               |
| `workflow_dispatch` for Dev  | Yes    | `:dev` built and pushed to GHCR  | Tech Lead runs the workflow and rolls the image on `dev-app`                            |
| `workflow_dispatch` for Test | Yes    | `:test` built and pushed to GHCR | Tech Lead runs the workflow (scheduled for the sprint QA cycle) and rolls on `test-app` |
| Release published on `main`  | Yes    | `:<semver>` and `:latest` built  | Prod rolls after the Tech Lead pulls and restarts on `prod-app`                         |

All image builds are manual. CI checks (lint, type-check, test, build verification) run on every PR and every push. No push event triggers a Docker image build or an environment roll.

Developers raise PRs against `dev`. Tech Lead promotes `dev -> test` by fast-forward merge and then triggers the `test` deploy when QA is ready. Tech Lead opens a release PR from `test -> main` and publishes a GitHub Release for Prod when the product owner signs off.

## 4. Initial Deployment (per environment)

Run for each environment, with env-specific `.env` values and the matching `S3_BUCKET_PREFIX`.

### 4.1 Prerequisites

Both VMs:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # log out and back in
sudo apt install -y nginx
```

### 4.2 DB Machine

```bash
mkdir -p ~/terral-db && cd ~/terral-db
nano docker-compose.yml          # paste contents of docker-compose.db.prod.yml from repo
```

Create named volumes once:

```bash
docker volume create terral_pgdata
docker volume create terral_redisdata
```

`.env`:

```
POSTGRES_DB=terral_prod
POSTGRES_USER=terral_user
POSTGRES_PASSWORD=<strong-random>
REDIS_PASSWORD=<strong-random>
```

```bash
chmod 600 .env
docker compose up -d
docker compose ps
```

Log rotation is configured inside `docker-compose.db.prod.yml` via:

```yaml
logging:
  driver: json-file
  options:
    max-size: "50m"
    max-file: "10"
```

### 4.3 App Machine

```bash
mkdir -p ~/terral-app && cd ~/terral-app
echo "<GITHUB_PAT>" | docker login ghcr.io -u <github-username> --password-stdin
nano docker-compose.yml          # paste contents of docker-compose.app.prod.yml from repo
```

`.env` for the app machine follows [`technical-specs/11-environment-configuration.md`](technical-specs/11-environment-configuration.md). Key values:

```
PORT=3000
APP_ENV=prod
DATABASE_URL=postgres://terral_user:<pw>@terral-db.internal:5432/terral_prod
REDIS_URL=redis://:<pw>@terral-db.internal:6379/0
JWT_PRIVATE_KEY="..."
JWT_PUBLIC_KEY="..."
QR_HMAC_SECRET="..."
S3_BUCKET=terral-shared
S3_BUCKET_PREFIX=prod/
S3_REGION=ap-southeast-1
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
```

Generate JWT keys on any machine with Bun:

```bash
bun run scripts/generate-jwt-keys.ts
# Copy the output into JWT_PRIVATE_KEY and JWT_PUBLIC_KEY on the app machine.
```

Start the app:

```bash
docker compose pull
docker compose up -d
docker compose logs app -f
```

Run migrations:

```bash
docker compose exec app bun run db/migrate.js
```

Seed base data (first deploy only):

```bash
docker compose exec app bun run db/seed-prod.js
# Creates Super Admin Admin1 / Admin123!, one Fieldman 1, one Fieldman 2.
# Change all three passwords immediately.
```

### 4.4 Nginx on the App Machine

`/etc/nginx/sites-available/terral`:

```nginx
server {
    listen 80;
    server_name <env>.terral.devoutsys.com;  # dev.terral.devoutsys.com / test.terral.devoutsys.com / <prod hostname>
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name <env>.terral.devoutsys.com;  # dev.terral.devoutsys.com / test.terral.devoutsys.com / <prod hostname>
    ssl_certificate     /etc/nginx/ssl/terral.crt;
    ssl_certificate_key /etc/nginx/ssl/terral.key;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 15M;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options SAMEORIGIN always;
    add_header X-Content-Type-Options nosniff always;
    add_header Referrer-Policy strict-origin-when-cross-origin always;
}
```

`server_name` is per-env: `dev.terral.devoutsys.com`, `test.terral.devoutsys.com`, and TBD for prod.

Logrotate for Nginx logs: `/etc/logrotate.d/nginx` ships with Ubuntu and rotates daily. Adjust to `rotate 14` for two weeks of retention.

### 4.5 Nginx Stream Proxy on the DB Machine

Add to `/etc/nginx/nginx.conf` or `/etc/nginx/modules-enabled/stream.conf`:

```nginx
stream {
  upstream postgres { server 127.0.0.1:5432; }
  upstream redis    { server 127.0.0.1:6379; }
  server {
    listen 5432;
    allow <app-machine-ip>;
    deny all;
    proxy_pass postgres;
  }
  server {
    listen 6379;
    allow <app-machine-ip>;
    deny all;
    proxy_pass redis;
  }
}
```

Verify `nginx -V` supports `--with-stream`. Install `nginx-full` if not.

### 4.6 TLS

- Dev and Test: self-signed certs via `openssl req -x509 ...`.
- Prod: corporate CA cert. Replace `terral.crt` and `terral.key` and `systemctl reload nginx`.

## 5. Updating to a New Release

### 5.1 Dev

Triggered by the Tech Lead running `Actions -> Deploy -> Run workflow -> environment=dev, tag=dev`. The workflow builds the `:dev` image. Then:

```bash
ssh dev-app
cd ~/terral-app
docker compose pull app
docker compose up -d --no-deps app
```

### 5.2 Test

Triggered by `Actions -> Deploy -> Run workflow -> environment=test, tag=test`. Used when QA is ready for a new sprint drop.

```bash
ssh test-app
cd ~/terral-app
docker compose pull app
docker compose up -d --no-deps app
```

### 5.3 Prod (release tag)

Publishing a GitHub Release builds and tags `:<semver>` and `:latest`. Tech Lead runs:

```bash
ssh prod-app
cd ~/terral-app
docker compose pull app
docker compose up -d --no-deps app
# If the release includes schema changes:
docker compose exec app bun run db/migrate.js
```

### 5.4 Verifying the Running Image

```bash
docker inspect --format='{{.Image}}' "$(docker compose ps -q app)"
docker images ghcr.io/pt-perkasa-pilar-utama/terral --format '{{.ID}} {{.Tag}}'
docker compose logs app --tail 30
curl -sf https://<env-host>/api/v1/health | jq .
```

### 5.5 Update With Schema Changes

When the release includes Drizzle migrations, run them before starting the app:

```bash
docker compose pull app
docker compose up -d --no-deps --no-start app    # create container, do not start
docker compose exec app bun run db/migrate.js
docker compose start app
```

## 6. Rollback

Pin the `image:` tag in `docker-compose.yml` to a prior version and restart:

```bash
cd ~/terral-app
nano docker-compose.yml          # image: ghcr.io/...:1.1.0 -> 1.0.0
docker compose up -d --no-deps app
```

Destructive schema migrations do not have automated down-migrations. Restore the nightly backup via `pg_dump / psql` (see §7.3).

## 7. Database Operations

### 7.1 Interactive psql

```bash
docker compose exec db psql -U terral_user -d terral_prod
```

| Command       | Description      |
| ------------- | ---------------- |
| `\dt`         | List tables      |
| `\d+ <table>` | Describe a table |
| `\du`         | List DB roles    |
| `\q`          | Quit             |

### 7.2 Migration Inspection

```bash
docker compose exec db psql -U terral_user -d terral_prod \
  -c "SELECT * FROM __drizzle_migrations ORDER BY created_at;"
```

### 7.3 Backup and Restore

```bash
# Backup
docker compose exec db pg_dump -U terral_user terral_prod > backup_$(date +%Y%m%d).sql

# Restore (destructive)
cat backup_20260101.sql | docker compose exec -T db psql -U terral_user terral_prod
```

Nightly backups: a cron on the DB machine pushes the dump to `s3://terral-shared/<env>/backups/YYYY-MM-DD.sql.gz`. Retention: 30 days.

### 7.4 Reset (non-production only)

```bash
docker compose exec db psql -U terral_user -d terral_dev \
  -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO terral_user;"
docker compose exec app bun run db/migrate.js
docker compose exec app bun run db/seed-dev.js
```

Never run this on Prod.

## 8. Disaster Recovery

| Failure                        | Recovery                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| App container refuses to start | `docker compose logs app --tail 200`. Common cause: missing env var. Fix `.env`, restart.                           |
| Migration fails mid-run        | Read the error. Inspect `__drizzle_migrations`. Restore from backup if data is partial.                             |
| DB machine lost                | Provision new VM, install Docker, restore `terral_pgdata` from nightly S3 backup, restart.                          |
| App machine lost               | Provision new VM, install Docker, pull image, copy `.env` from secure storage, restart.                             |
| S3 bucket corruption           | Versioning enabled. Restore affected objects by hand via the AWS Console.                                           |
| Credential leak                | Rotate `JWT_PRIVATE_KEY`, `QR_HMAC_SECRET`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, S3 IAM keys. Restart containers. |

Escalation: Tech Lead is the only person authorized to execute production restores.
