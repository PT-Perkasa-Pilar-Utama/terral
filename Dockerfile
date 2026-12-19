# syntax=docker/dockerfile:1.7

# Multi-stage build for the Terral app. The runtime image contains ONLY the
# Next.js standalone build output plus the static and public assets — no
# TypeScript sources, no dev dependencies, no tests, no docs.
#
#   docker build -t ghcr.io/pt-perkasa-pilar-utama/terral:<tag> .
#
# The CI deploy workflow (`.github/workflows/deploy.yml`) tags the image with
# the environment name (`dev`/`test`) or the semver release tag for prod.

# ---------- Stage 1: deps + build -----------------------------------------
FROM oven/bun:1.5.0-debian AS builder
WORKDIR /build

# Install dependencies first so the docker layer cache reuses them when the
# source changes but the lockfile does not.
COPY package.json bun.lock ./
COPY packages/shared/package.json packages/shared/package.json
COPY scripts/ ./scripts/
RUN bun install --frozen-lockfile

# Copy the rest of the source tree (filtered by .dockerignore).
COPY . .

# Regenerate the OpenAPI spec at build time so the runtime image carries the
# canonical `public/openapi.json` (`bun run build` chains openapi:generate
# automatically; explicit here for the curious reader).
RUN bun run build

# Bundle the database CLI scripts so the runtime image can run migrations and
# seeds WITHOUT shipping the TypeScript source tree. Each script emits a
# self-contained JS file under `dist/db/`. `drizzle-orm` is bundled INTO the
# file because the Next.js standalone `node_modules/` only contains what the
# server bundle needs; we cannot rely on it for resolution at exec time. We
# leave `bun` external because it's the runtime itself.
RUN bun build src/db/migrate.ts \
  --target=bun --format=esm --outfile=dist/db/migrate.js \
  --external bun \
 && bun build src/db/seed-dev.ts \
  --target=bun --format=esm --outfile=dist/db/seed-dev.js \
  --external bun \
 && bun build src/db/seed-prod.ts \
  --target=bun --format=esm --outfile=dist/db/seed-prod.js \
  --external bun \
 && bun build src/db/seed-qa.ts \
  --target=bun --format=esm --outfile=dist/db/seed-qa.js \
  --external bun \
 && bun build scripts/healthcheck.ts \
  --target=bun --format=esm --outfile=dist/healthcheck.js \
  --external bun

# ---------- Stage 2: runtime ----------------------------------------------
FROM oven/bun:1.5.0-slim AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
WORKDIR /app

# Add a non-root user. The standalone server is fine running as a regular UID.
RUN groupadd --system --gid 1001 terral \
 && useradd  --system --uid 1001 --gid terral terral

# Copy only the build artifacts. The standalone server bundles its own minimal
# `node_modules/` containing the runtime deps Next.js detected. `.next/static`
# and `public/` ship alongside as Next.js expects them.
COPY --from=builder --chown=terral:terral /build/.next/standalone ./
COPY --from=builder --chown=terral:terral /build/.next/static ./.next/static
COPY --from=builder --chown=terral:terral /build/public ./public

# `openapi.json` is generated at repo root (not `public/`) so it is never
# statically served without the access-key gate in
# src/app/api/v1/docs/openapi.json/route.ts. Copy it explicitly since it
# would otherwise be dropped from the runtime image.
COPY --from=builder --chown=terral:terral /build/openapi.json ./openapi.json

# Database CLI bundle + the SQL migrations the bundle needs at runtime. The
# bundle imports the migrations folder via the Drizzle migrator, so the SQL
# files have to ride along. None of the original TypeScript source ships.
COPY --from=builder --chown=terral:terral /build/dist/db ./dist/db
COPY --from=builder --chown=terral:terral /build/src/db/migrations ./dist/db/migrations
COPY --from=builder --chown=terral:terral /build/dist/healthcheck.js ./dist/healthcheck.js

USER terral
EXPOSE 3000

# `server.js` is the standalone server bootstrap Next.js emits. We run it
# under Bun so we still get Bun.SQL / Bun.s3 / Bun.password at runtime.
#
# In-container ops (run with `docker compose exec app ...`):
#   bun dist/db/migrate.js        # apply pending migrations
#   bun dist/db/seed-prod.js      # seed baseline accounts (idempotent)
#   bun dist/db/seed-dev.js       # add the smoke master data on top
CMD ["bun", "server.js"]
