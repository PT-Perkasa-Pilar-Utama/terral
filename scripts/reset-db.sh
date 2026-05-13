#!/usr/bin/env bash
# Postgres + Redis state reset for local development.
#
# Usage:
#   bash scripts/reset-db.sh wipe         # stop containers, delete named volumes
#   bash scripts/reset-db.sh empty        # drop & recreate the terral database
#   bash scripts/reset-db.sh empty:seed   # empty then re-seed dev data
#   bash scripts/reset-db.sh fresh        # wipe + recreate volumes + migrate
#   bash scripts/reset-db.sh fresh:seed   # fresh + seed dev data

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

color() { printf '\033[1;36m%s\033[0m\n' "$*"; }
err()   { printf '\033[1;31m%s\033[0m\n' "$*" >&2; }

mode="${1:-}"
if [ -z "$mode" ]; then
  err "Usage: bash scripts/reset-db.sh {wipe|empty|empty:seed|fresh|fresh:seed}"
  exit 1
fi

postgres_args=(exec -T db psql -U terral_user -d postgres)
db_name="terral"

drop_and_recreate() {
  color "==> Dropping and recreating $db_name"
  docker compose "${postgres_args[@]}" -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS $db_name WITH (FORCE);"
  docker compose "${postgres_args[@]}" -v ON_ERROR_STOP=1 -c "CREATE DATABASE $db_name OWNER terral_user;"
  color "==> Flushing Redis"
  docker compose exec -T redis redis-cli FLUSHALL >/dev/null
}

wipe_volumes() {
  color "==> Stopping containers"
  docker compose down
  color "==> Removing named volumes"
  docker volume rm -f terral-dev_terral_pgdata terral-dev_terral_redisdata >/dev/null 2>&1 || true
}

start_stack() {
  color "==> Starting stack"
  docker compose up -d db redis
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
}

run_migrate() {
  color "==> Running migrations"
  bun run db:migrate
}

run_seed() {
  color "==> Seeding dev data"
  bun run db:seed
}

case "$mode" in
  wipe)
    wipe_volumes
    ;;
  empty)
    drop_and_recreate
    run_migrate
    ;;
  empty:seed)
    drop_and_recreate
    run_migrate
    run_seed
    ;;
  fresh)
    wipe_volumes
    start_stack
    run_migrate
    ;;
  fresh:seed)
    wipe_volumes
    start_stack
    run_migrate
    run_seed
    ;;
  *)
    err "Unknown mode: $mode"
    err "Usage: bash scripts/reset-db.sh {wipe|empty|empty:seed|fresh|fresh:seed}"
    exit 1
    ;;
esac

color "==> Done"
