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
4. [Local GHCR Publishing](#4-local-ghcr-publishing)
5. [Initial Deployment (per environment)](#5-initial-deployment-per-environment)
6. [Updating to a New Release](#6-updating-to-a-new-release)
7. [Rollback](#7-rollback)
8. [Database Operations](#8-database-operations)
9. [Disaster Recovery](#9-disaster-recovery)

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

| Event                        | CI run | Image build trigger                                                   | Deploy behavior                                                                       |
| ---------------------------- | ------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| PR opened against `dev`      | Yes    | No image built                                                        | No deploy                                                                             |
| Push or merge to any branch  | Yes    | No image built                                                        | No deploy                                                                             |
| `workflow_dispatch` for Dev  | Yes    | `:dev`, `:dev-<version>`, `:<version>` pushed to GHCR                 | Tech Lead runs the workflow with an explicit `version` input; Jenkins rolls `dev-app` |
| `workflow_dispatch` for Test | Yes    | `:test`, `:test-<version>`, `:<version>` pushed to GHCR               | Tech Lead runs the workflow before QA; Jenkins rolls `test-app`                       |
| `workflow_dispatch` for Prod | Yes    | `:prod`, `:prod-<version>`, `:<version>` pushed to GHCR               | Reserved for hotfix re-publishes; preferred path is a Release tag (see below)         |
| Release published on `main`  | Yes    | `:<semver>`, `:<major>.<minor>`, `:prod`, `:prod-<semver>`, `:latest` | Tech Lead cuts a Release; Jenkins on `prod-app` rolls after the Release is published  |

### Image tag scheme

Every workflow run publishes **both a sliding pointer and an immutable semver tag**. The sliding pointer is what Jenkins follows by default; the semver is the pin for rollbacks and audit.

| Tag                | Mutability | Purpose                                                                                   |
| ------------------ | ---------- | ----------------------------------------------------------------------------------------- |
| `:dev`             | sliding    | Latest dev build. `TERRAL_IMAGE_TAG=dev` in `~/terral-app/.env` on `dev-app` follows it.  |
| `:dev-<version>`   | immutable  | Pinned dev artifact (e.g. `:dev-0.1.0`). Use for reproducible rollbacks on dev.           |
| `:test`            | sliding    | Latest test build. `TERRAL_IMAGE_TAG=test` on `test-app`.                                 |
| `:test-<version>`  | immutable  | Pinned test artifact (e.g. `:test-0.1.0`).                                                |
| `:prod`            | sliding    | Latest production build. `TERRAL_IMAGE_TAG=prod` on `prod-app`.                           |
| `:prod-<version>`  | immutable  | Pinned production artifact (e.g. `:prod-1.2.3`). Use for rollbacks on prod.               |
| `:<version>`       | immutable  | Bare semver (e.g. `:0.1.0`, `:1.2.3`). Same digest as the env-scoped pin.                 |
| `:<major>.<minor>` | sliding    | Patch tracker (e.g. `:1.2`). Released-only.                                               |
| `:latest`          | sliding    | Most recent production release. Convenience pointer; do **not** rely on it for rollbacks. |

`workflow_dispatch` reads the `version` from **`package.json`** — there is no version input on the form. Before each dispatch the Tech Lead bumps the version, commits, and pushes; the workflow then:

1. Reads `version` via `jq -r '.version' package.json` and validates against `MAJOR.MINOR.PATCH[-prerelease][+build]`.
2. Checks GHCR for an existing `<env>-<version>` tag and **fails** if the tag was already published — that is the forcing function. A duplicate dispatch with the same `package.json` version aborts before the build runs.
3. Builds, slims, and pushes the three tags listed above.

Bump procedure (one of):

```bash
# either edit package.json directly, or:
bun pm pkg set version=0.2.0
git add package.json bun.lock
git commit -m "chore(release): v0.2.0"
git push
```

`release` events derive `version` from the git tag (e.g. `v1.2.3` → `1.2.3`) and follow the standard release-only tag scheme (no `package.json` read).

The `App VM` `~/terral-app/.env` decides which tag the runtime follows. Set `TERRAL_IMAGE_TAG=dev`, `test`, or `prod` to track the environment sliding tag, or pin an immutable tag such as `dev-0.4.0`, `test-0.4.0`, or `prod-1.2.3`. Jenkins (`§4.7`) passes the value through to the matching `deploy/<env>/docker-compose.app.yml` file without modification.

All image builds are manual. CI checks (lint, type-check, test, build verification) run on every PR and every push. No push event triggers a Docker image build or an environment roll.

Once an image is in GHCR, the actual **pull-and-roll on the App VM is performed by Jenkins** (§4.7), not by an SSH session. The `docker compose pull` and `docker compose up -d` commands shown in §5 are what the Jenkins job runs internally. Jenkins authenticates to the repo via a per-environment **read-only SSH deploy key**, so it can clone the environment-specific app Compose file and `deploy/` but cannot push.

Developers raise PRs against `dev`. Tech Lead promotes `dev -> test` by fast-forward merge and then triggers the `test` deploy when QA is ready. Tech Lead opens a release PR from `test -> main` and publishes a GitHub Release for Prod when the product owner signs off.

## 4. Local GHCR Publishing

Use `scripts/deploy-local.ts` when you need to build and push the same GHCR tags from a local machine instead of GitHub Actions. The script builds the Docker image, runs docker-slim unless you opt out, tags the result, and pushes to `ghcr.io/pt-perkasa-pilar-utama/terral`.

### 4.1 Prerequisites

```bash
docker login ghcr.io
```

You need a GHCR token with package write access. The script does not accept tokens or print secrets. It reads the repository from `remote.origin.url`; set `GHCR_REPO=owner/repo` if you are publishing from a fork or a checkout without the GitHub remote.

Install either `docker-slim` or `slim` if you want parity with the GitHub workflow. Use `--skip-slim` only when you accept publishing the full `terral:fat` image.

### 4.2 Dry run

Run this before a publish:

```bash
bun run deploy:local --env dev --dry-run
```

A dirty working tree stops the command. During development of the script itself, add `--allow-dirty`:

```bash
bun run deploy:local --env dev --dry-run --allow-dirty
```

### 4.3 Environment publish

```bash
bun run deploy:local --env dev
bun run deploy:local --env test
bun run deploy:local --env prod
```

The script reads `version` from `package.json` and publishes the same tags as `workflow_dispatch`:

```text
ghcr.io/pt-perkasa-pilar-utama/terral:<env>
ghcr.io/pt-perkasa-pilar-utama/terral:<env>-<version>
ghcr.io/pt-perkasa-pilar-utama/terral:<version>
```

Before it builds, the script checks GHCR for `<env>-<version>` and exits if that immutable tag already exists. Bump `package.json` before publishing again. Use `--allow-duplicate` only to repair a known bad local publish.

### 4.4 Release publish

```bash
bun run deploy:local --release 1.2.3
```

Release mode publishes the same tags as a GitHub Release event:

```text
ghcr.io/pt-perkasa-pilar-utama/terral:1.2.3
ghcr.io/pt-perkasa-pilar-utama/terral:1.2
ghcr.io/pt-perkasa-pilar-utama/terral:prod
ghcr.io/pt-perkasa-pilar-utama/terral:prod-1.2.3
ghcr.io/pt-perkasa-pilar-utama/terral:latest
```

### 4.5 Options

| Option                 | Use                                                         |
| ---------------------- | ----------------------------------------------------------- |
| `--dry-run`            | Print Docker commands and tags without building or pushing. |
| `--skip-slim`          | Push `terral:fat` instead of `terral:slim`.                 |
| `--allow-dirty`        | Permit a publish with uncommitted local changes.            |
| `--allow-duplicate`    | Skip the existing `<env>-<version>` GHCR check.             |
| `GHCR_REPO=owner/repo` | Override repository detection from `git remote.origin.url`. |

Local publishing only registers images in GHCR. Jenkins still performs the pull-and-roll on the App VM.

## 5. Initial Deployment (per environment)

Run for each environment, with env-specific `.env` values and the matching `S3_BUCKET_PREFIX`.

### 4.1 Prerequisites

Both VMs:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # log out and back in
sudo apt install -y nginx
```

### 4.2 DB Machine

Each hosted environment has its own DB-machine Compose file:

| Environment | DB VM     | Compose file                        | Database      | External volumes                              |
| ----------- | --------- | ----------------------------------- | ------------- | --------------------------------------------- |
| Dev         | `dev-db`  | `deploy/dev/docker-compose.db.yml`  | `terral_dev`  | `terral_dev_pgdata`, `terral_dev_redisdata`   |
| Test        | `test-db` | `deploy/test/docker-compose.db.yml` | `terral_test` | `terral_test_pgdata`, `terral_test_redisdata` |
| Prod        | `prod-db` | `deploy/prod/docker-compose.db.yml` | `terral_prod` | `terral_pgdata`, `terral_redisdata`           |

Fetch the deployment files from GitHub, then copy the files for the target environment:

```bash
# Choose the matching environment and branch:
# dev  -> dev
# test -> test
# prod -> main
ENV=dev
BRANCH=dev

mkdir -p ~/terral-deploy-source
cd ~/terral-deploy-source

git clone --branch "$BRANCH" --single-branch --filter=blob:none --sparse git@github.com:PT-Perkasa-Pilar-Utama/terral.git .
git sparse-checkout set --no-cone /deploy/

mkdir -p ~/terral-db
cp deploy/$ENV/docker-compose.db.yml ~/terral-db/docker-compose.yml
cp deploy/$ENV/.env.db.example ~/terral-db/.env
```

Edit `~/terral-db/.env` and replace every placeholder with the real environment value before starting the containers.

Create the named volumes once, **before** the first `docker compose up`:

```bash
# Dev
docker volume create terral_dev_pgdata
docker volume create terral_dev_redisdata

# Test
docker volume create terral_test_pgdata
docker volume create terral_test_redisdata

# Prod
docker volume create terral_pgdata
docker volume create terral_redisdata
```

The volumes are declared as `external: true` with explicit `name:` values in the DB Compose files. Two consequences:

- `docker compose down` and even **`docker compose down -v` will NOT delete
  them**. They survive container teardown, image upgrades, and machine
  reboots. Only `docker volume rm <volume-name>` removes them.
- The volumes belong to the Docker engine, not to this compose project, so
  the same names are reusable across re-cloning the repo or moving the
  compose file.

`.env` on the DB machine:

```
POSTGRES_DB=terral_dev      # dev-db; use terral_test or terral_prod in other environments
POSTGRES_USER=terral_user
POSTGRES_PASSWORD=<strong-random>
REDIS_PASSWORD=<strong-random>
```

```bash
chmod 600 .env
docker compose up -d
docker compose ps
```

Log rotation is configured inside each `deploy/<env>/docker-compose.db.yml` via:

```yaml
logging:
  driver: json-file
  options:
    max-size: "50m"
    max-file: "10"
```

### 4.2.1 Postgres dump and restore

`pg_dump` against the running container, no need to install the client locally:

```bash
# Logical dump (custom format — preferred; supports parallel restore).
docker compose exec -T db pg_dump \
  -U terral_user -d terral_prod -Fc \
  > terral_prod_$(date -u +%Y%m%dT%H%M%SZ).dump

# Plain SQL dump (slower restore but human-readable for triage).
docker compose exec -T db pg_dump -U terral_user -d terral_prod \
  > terral_prod_$(date -u +%Y%m%dT%H%M%SZ).sql
```

Restore into an empty `terral_prod` database on the same machine:

```bash
docker compose exec -T db psql -U terral_user -d postgres \
  -c "DROP DATABASE IF EXISTS terral_prod WITH (FORCE);" \
  -c "CREATE DATABASE terral_prod OWNER terral_user;"

cat terral_prod_2026-01-10T0000Z.dump | \
  docker compose exec -T db pg_restore -U terral_user -d terral_prod --clean --if-exists -Fc -
```

Schedule daily dumps from a cron entry on the DB machine. Keep at least 7
nightly + 4 weekly copies off-host (S3, object storage, or an out-of-band
host you control).

### 4.3 App Machine

Each hosted environment has its own app-machine Compose file:

| Environment | App VM     | Compose file                         | Default image tag |
| ----------- | ---------- | ------------------------------------ | ----------------- |
| Dev         | `dev-app`  | `deploy/dev/docker-compose.app.yml`  | `dev`             |
| Test        | `test-app` | `deploy/test/docker-compose.app.yml` | `test`            |
| Prod        | `prod-app` | `deploy/prod/docker-compose.app.yml` | `prod`            |

Fetch the deployment files from GitHub, then copy the files for the target environment:

```bash
# Choose the matching environment and branch:
# dev  -> dev
# test -> test
# prod -> main
ENV=dev
BRANCH=dev

mkdir -p ~/terral-deploy-source
cd ~/terral-deploy-source

git clone --branch "$BRANCH" --single-branch --filter=blob:none --sparse git@github.com:PT-Perkasa-Pilar-Utama/terral.git .
git sparse-checkout set --no-cone /deploy/

mkdir -p ~/terral-app
cp deploy/$ENV/docker-compose.app.yml ~/terral-app/docker-compose.yml
cp deploy/$ENV/.env.app.example ~/terral-app/.env

cd ~/terral-app
echo "<GITHUB_PAT>" | docker login ghcr.io -u <github-username> --password-stdin
```

Edit `~/terral-app/.env` and replace every placeholder with the real environment value before starting the container.

`.env` for the app machine follows [`technical-specs/11-environment-configuration.md`](technical-specs/11-environment-configuration.md). Key values:

```
TERRAL_IMAGE_TAG=dev             # dev, test, prod, or an immutable env-scoped tag
PORT=3000
APP_ENV=dev                      # dev, test, or prod
DATABASE_URL=postgres://terral_user:<pw>@terral-db.internal:5432/terral_dev
REDIS_URL=redis://:<pw>@terral-db.internal:6379/0
JWT_PRIVATE_KEY="..."
JWT_PUBLIC_KEY="..."
QR_HMAC_SECRET="..."
S3_BUCKET=terral-shared
S3_BUCKET_PREFIX=dev/             # dev/, test/, or prod/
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

Application logs are runtime container stdout/stderr. They are available through `docker compose logs`; no application log files are expected to exist inside the built image.

Run migrations inside the app container:

```bash
docker compose exec app bun dist/db/migrate.js
```

The `dist/db/` JS files are built by the multi-stage `Dockerfile` from
`src/db/migrate.ts`, `src/db/seed-{dev,prod,qa}.ts` and ship in the runtime
image. The TypeScript source itself is NOT in the image — the bundles are
self-contained and resolve `drizzle-orm` from within the bundle.

Seed base data (first deploy only):

```bash
docker compose exec app bun dist/db/seed-prod.js
# Creates Super Admin Admin1 / Admin123!, one Fieldman 1, one Fieldman 2.
# Change all three passwords immediately.
```

### 4.3.1 In-container database ops

The same bundles support every administrative DB task. All run against the
`DATABASE_URL` the app container already has from its `.env`, so no
credentials need to be re-supplied.

```bash
# Apply pending migrations (idempotent — Drizzle tracks state in
# drizzle.__drizzle_migrations).
docker compose exec app bun dist/db/migrate.js

# Re-seed prod accounts (idempotent on ux_users_username).
docker compose exec app bun dist/db/seed-prod.js

# QA load: prod accounts + dev master data (only for the test environment).
docker compose exec app bun dist/db/seed-qa.js
```

### 4.3.2 Resetting prod / test data (dangerous)

`docker compose down -v` is **safe** for the hosted compose files because the
Postgres volumes are external and external volumes are never auto-removed. To
intentionally wipe data, use one of these explicit steps on the DB machine.

Before any reset, confirm the target database name and take an off-host backup.
Use the environment database name (`terral`, `terral_dev`, `terral_test`, or
`terral_prod`) in the commands below.

```bash
DB_NAME=terral
APP_COMPOSE=~/terral/docker-compose.yml
```

#### Empty data only, keep schema and migration history

Use this when the schema is healthy and you only want to clear rows. This keeps
Drizzle migration history intact, so it must **not** be used to repair a missing
`users` table or other missing schema objects.

```bash
docker compose exec -T db psql -U terral_user -d "$DB_NAME" <<'SQL'
DO $$ DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT schemaname, tablename FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    EXECUTE 'TRUNCATE TABLE '
      || quote_ident(r.schemaname) || '.' || quote_ident(r.tablename)
      || ' RESTART IDENTITY CASCADE';
  END LOOP;
END $$;
SQL
```

#### Full schema rebuild, reset migration history

Use this when migration verification reports missing required tables after
`bun dist/db/migrate.js`, for example missing `users`, `customers`, or
`travel_allowance_rates`. Dropping `public` alone is not enough if the
`drizzle` schema still records `0000_initial` as applied; Drizzle will skip the
initial migration and the tables will stay missing.

```bash
docker compose exec -T db psql -U terral_user -d "$DB_NAME" <<'SQL'
DROP SCHEMA IF EXISTS public CASCADE;
DROP SCHEMA IF EXISTS drizzle CASCADE;
CREATE SCHEMA public;
SQL

docker compose -f "$APP_COMPOSE" exec app bun dist/db/migrate.js

# Non-production only: load dev/QA master data after rebuilding the schema.
docker compose -f "$APP_COMPOSE" exec app bun dist/db/seed-dev.js

# Production only: seed baseline accounts, then rotate passwords immediately.
# docker compose -f "$APP_COMPOSE" exec app bun dist/db/seed-prod.js
```

#### Nuclear volume reset

Use this only for disposable dev/test data, or with explicit Tech Lead approval
and an off-host backup for production.

```bash
docker compose down
docker volume rm terral_dev_pgdata
docker volume create terral_dev_pgdata
docker compose up -d

docker compose -f "$APP_COMPOSE" exec app bun dist/db/migrate.js
docker compose -f "$APP_COMPOSE" exec app bun dist/db/seed-dev.js
```

For local development the same operations are wrapped in `scripts/reset-db.sh`
(`wipe` / `empty` / `empty:seed` / `fresh` / `fresh:seed`); see
[`../scripts/reset-db.sh`](../scripts/reset-db.sh).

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
        # Overwrite, never append: rate limiting and audit logs trust the first hop.
        proxy_set_header X-Forwarded-For $remote_addr;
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

### 4.7 Jenkins on the App Machine

Jenkins runs **on the App VM** alongside the Next.js container. Its only
responsibility is **pull-and-roll**: it does not build images and it does not
generate migrations.

```
GitHub Actions ──build──▶ GHCR (ghcr.io/.../terral:<tag>)
                              │
                              ▼
                          Jenkins (App VM)
                              │
                              ├── git fetch  (deploy key, read-only)
                              │     └── deploy/<env>/docker-compose.app.yml,
                              │         deploy/nginx-app.conf,
                              │         release notes
                              │
                              └── docker compose pull && up -d
                                    └── (optional) docker compose exec app
                                          bun dist/db/migrate.js
```

**Deploy-key setup.** Each environment's Jenkins gets its own read-only SSH
deploy key. Generate on the App VM:

```bash
ssh-keygen -t ed25519 -C "terral-jenkins-<env>@app-vm" -f ~/.ssh/terral_deploy
```

In GitHub: **Settings → Deploy keys → Add deploy key** for the Terral repo.
Paste `~/.ssh/terral_deploy.pub`. **Do NOT tick "Allow write access"** — this
key is read-only by policy. Use one key per environment (dev / test / prod)
so a compromised VM only loses the read scope of one environment.

Verify:

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/terral_deploy -o IdentitiesOnly=yes' \
  git ls-remote git@github.com:<org>/terral.git | head -3
```

A write attempt must fail — that proves the key is read-only:

```bash
GIT_SSH_COMMAND='ssh -i ~/.ssh/terral_deploy -o IdentitiesOnly=yes' \
  git push origin HEAD 2>&1 | grep -i 'read-only access'
# expected: "ERROR: The key you are authenticating with has been marked as read-only."
```

**What Jenkins pulls from the repo.** Only the operational files that change
infrequently. The image itself is pulled from GHCR using the same `docker
login` credentials documented in §4.3.

| File                                  | Purpose                                          |
| ------------------------------------- | ------------------------------------------------ |
| `deploy/<env>/docker-compose.app.yml` | Compose spec for the runtime container           |
| `deploy/nginx-app.conf`               | Nginx site config (when changed; manual reload)  |
| Release tag / `package.json` version  | For posting back the deployed version to Jenkins |

**Jenkinsfile.** A minimal pipeline lives at `deploy/Jenkinsfile`
(TL deliverable; not in repo yet). The stages are:

1. **Checkout** the repo via the read-only deploy key.
2. **Select compose file** from the Jenkins environment parameter: `deploy/dev/docker-compose.app.yml`, `deploy/test/docker-compose.app.yml`, or `deploy/prod/docker-compose.app.yml`.
3. **GHCR login** via a Jenkins credential (`ghcr-pull-token`, read:packages
   scope only).
4. **Pull image**: `docker compose -f "$COMPOSE_FILE" pull app`.
5. **Health probe** against the currently running container so the rollback
   target is captured.
6. **Roll**: `docker compose -f "$COMPOSE_FILE" up -d --no-deps app`.
7. **Migrate** (gated on a `RUN_MIGRATIONS` checkbox parameter):
   `docker compose -f "$COMPOSE_FILE" exec -T app bun dist/db/migrate.js`.
8. **Post-roll health probe** against `https://<env-host>/api/v1/health`. If
   it fails, the pipeline rolls back to the digest captured in step 5.

**Trigger.** Jenkins jobs are **manual** (`Build with Parameters`) and the
parameter is the GHCR tag to deploy. Webhook auto-rolls are deliberately
off until the suite is proven stable on Dev.

**Secrets.** Only two credentials live in Jenkins:

- `ghcr-pull-token` — GitHub PAT, scope `read:packages` only.
- `terral-deploy-key-<env>` — the read-only SSH key above.

The runtime `.env` is **not** in Jenkins; it lives on the App VM at
`~/terral-app/.env` (§4.3). Jenkins must never log or echo `.env` contents.

## 5. Updating to a New Release

The commands shown here are what the Jenkins pull-and-roll job (§4.7) runs
internally. Run them manually only as a fallback when Jenkins itself is
down; in normal operation Tech Lead clicks **Build with Parameters** on the
relevant Jenkins job after the GHCR image is published.

### 5.1 Dev

1. Bump `package.json` version, commit, push to `dev`:

   ```bash
   bun pm pkg set version=0.2.0
   git add package.json bun.lock
   git commit -m "chore(release): v0.2.0"
   git push origin dev
   ```

2. Tech Lead runs **Actions → Deploy → Run workflow** with `environment=dev`. The workflow reads the version from `package.json`, refuses to proceed if `:dev-<version>` already exists in GHCR, and otherwise publishes `:dev`, `:dev-<version>`, and `:<version>`.

3. Jenkins on `dev-app` rolls it (manual `Build with Parameters`, `IMAGE_TAG=dev` for sliding or `IMAGE_TAG=dev-<version>` to pin). The underlying compose commands:

   ```bash
   ssh dev-app
   cd ~/terral-app
   docker compose -f deploy/dev/docker-compose.app.yml pull app
   docker compose -f deploy/dev/docker-compose.app.yml up -d --no-deps app
   ```

### 5.2 Test

Same flow as Dev with `environment=test`. Bump `package.json`, push, dispatch; the workflow publishes `:test`, `:test-<version>`, and `:<version>`.

```bash
ssh test-app
cd ~/terral-app
docker compose -f deploy/test/docker-compose.app.yml pull app
docker compose -f deploy/test/docker-compose.app.yml up -d --no-deps app
```

### 5.3 Prod (release tag)

Publishing a GitHub Release on `main` triggers the workflow without manual inputs. The image is built and pushed with:

- `:<semver>` (e.g. `:1.2.3`)
- `:<major>.<minor>` (e.g. `:1.2`)
- `:prod` (sliding)
- `:prod-<semver>` (immutable)
- `:latest` (sliding production pointer)

Tech Lead rolls Prod after the Release is published:

```bash
ssh prod-app
cd ~/terral-app
docker compose -f deploy/prod/docker-compose.app.yml pull app
docker compose -f deploy/prod/docker-compose.app.yml up -d --no-deps app
# If the release includes schema changes:
docker compose -f deploy/prod/docker-compose.app.yml exec app bun dist/db/migrate.js
```

Hotfix re-publish without a Release: bump `package.json`, push, then `Actions → Deploy → Run workflow` with `environment=prod`. The workflow publishes the same env-scoped tags (`:prod`, `:prod-<version>`, `:<version>`) but does **not** advance `:latest` or `:<major>.<minor>` — those only move on a Release. Reserved for emergency rollouts when a Release tag isn't appropriate.

### 5.4 Verifying the Running Image

```bash
docker inspect --format='{{.Image}}' "$(docker compose ps -q app)"
docker images ghcr.io/pt-perkasa-pilar-utama/terral --format '{{.ID}} {{.Tag}}'
docker compose logs app --tail 30
curl -sf https://<env-host>/api/v1/health | jq .
```

### 5.5 Update With Schema Changes

When the release includes Drizzle migrations, run the bundled migration script
from the app container after rolling the new image:

```bash
docker compose pull app
docker compose up -d --no-deps app
docker compose exec app bun dist/db/migrate.js
```

The migration script resolves SQL files from `/app/dist/db/migrations` in the
runtime image. If migration verification reports missing required tables, use
the full schema rebuild procedure in §4.3.2; do not retry seed first.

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
docker compose exec db psql -U terral_user -d terral \
  -c "SELECT * FROM drizzle.__drizzle_migrations ORDER BY created_at;"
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

Use this when Dev/Test can be fully rebuilt. It drops both application tables
and Drizzle migration history, then re-applies migrations from the bundled
runtime image.

```bash
DB_NAME=terral_dev

docker compose exec -T db psql -U terral_user -d 'terral' <<'SQL'
DROP SCHEMA IF EXISTS public CASCADE;
DROP SCHEMA IF EXISTS drizzle CASCADE;
CREATE SCHEMA public;
SQL

docker compose exec app bun dist/db/migrate.js
docker compose exec app bun dist/db/seed-dev.js
```

Never run this on Prod. For production recovery, restore from backup or follow
the Tech Lead-approved full schema rebuild procedure in §4.3.2.

## 8. Disaster Recovery

| Failure                        | Recovery                                                                                                            |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| App container refuses to start | `docker compose logs app --tail 200`. Common cause: missing env var. Fix `.env`, restart.                           |
| Migration fails mid-run        | Read the error. Inspect `drizzle.__drizzle_migrations`. Restore from backup if data is partial.                     |
| DB machine lost                | Provision new VM, install Docker, restore `terral_pgdata` from nightly S3 backup, restart.                          |
| App machine lost               | Provision new VM, install Docker, pull image, copy `.env` from secure storage, restart.                             |
| S3 bucket corruption           | Versioning enabled. Restore affected objects by hand via the AWS Console.                                           |
| Credential leak                | Rotate `JWT_PRIVATE_KEY`, `QR_HMAC_SECRET`, `POSTGRES_PASSWORD`, `REDIS_PASSWORD`, S3 IAM keys. Restart containers. |

Escalation: Tech Lead is the only person authorized to execute production restores.
