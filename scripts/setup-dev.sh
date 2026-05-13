#!/usr/bin/env bash
# Idempotent first-time dev environment setup. Run once after cloning:
#
#   bash scripts/setup-dev.sh
#
# Re-running is safe — every step short-circuits if already done.

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

color() { printf '\033[1;36m%s\033[0m\n' "$*"; }
warn()  { printf '\033[1;33m%s\033[0m\n' "$*"; }
err()   { printf '\033[1;31m%s\033[0m\n' "$*" >&2; }

need() {
  command -v "$1" >/dev/null 2>&1 || { err "Missing dependency: $1"; exit 1; }
}

color "==> Checking prerequisites"
need bun
need docker
docker compose version >/dev/null 2>&1 || { err "Docker Compose v2 plugin is required"; exit 1; }

color "==> Installing JS dependencies"
bun install

color "==> Ensuring .env exists"
if [ ! -f .env ]; then
  cp .env.example .env
  warn "Created .env from .env.example. Fill in any blank fields before running long-form services."
else
  warn ".env already present — leaving it alone."
fi

color "==> Generating JWT keypair if absent"
if ! grep -q '^JWT_PRIVATE_KEY=.\+' .env || ! grep -q '^JWT_PUBLIC_KEY=.\+' .env; then
  # Append the two key lines without clobbering existing env vars.
  bun run generate-jwt-keys >> .env
  warn "Appended new JWT_PRIVATE_KEY / JWT_PUBLIC_KEY to .env."
else
  warn "JWT keys already present in .env."
fi

color "==> Setting QR_HMAC_SECRET if absent"
if ! grep -q '^QR_HMAC_SECRET=.\+' .env; then
  secret="$(openssl rand -base64 32 | tr -d '\n')"
  printf '\nQR_HMAC_SECRET=%s\n' "$secret" >> .env
fi

color "==> Starting Postgres + Redis (docker compose)"
docker compose up -d db redis

color "==> Waiting for healthy DB"
attempts=0
until docker compose ps --format json | grep -q '"Health":"healthy"' ; do
  attempts=$((attempts + 1))
  if [ "$attempts" -gt 30 ]; then
    err "Database did not become healthy in 60s"
    docker compose ps
    exit 1
  fi
  sleep 2
done

color "==> Running migrations"
bun run db:migrate

color "==> Seeding dev data"
bun run db:seed

color "==> Done"
cat <<'NEXT'
Next steps:
  bun run dev               # http://localhost:3000  (UI + /api/v1)
  bun run db:studio         # Drizzle Studio
  bun run openapi:watch     # Regenerate public/openapi.json on every change

Default login: Admin1 / Admin123!
NEXT
