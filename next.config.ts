import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

// Pin Turbopack's workspace root to this repo so Next.js does not climb up
// the directory tree looking for a lockfile and pick a stray one.
const REPO_ROOT = dirname(fileURLToPath(import.meta.url));

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // `output: "standalone"` emits `.next/standalone/server.js` plus a minimal
  // node_modules tree containing only the dependencies the runtime actually
  // touches. The production Docker image copies that output + `.next/static`
  // + `public/` and runs the server with Bun. Source code, tests, and dev
  // dependencies never reach the runtime image.
  output: "standalone",
  // `pino` (and its optional `pino-pretty` transport) uses dynamic
  // `require()` internally for its transport system, which Turbopack's
  // bundler cannot statically resolve. Without this, `next dev` (used as
  // Playwright's webServer in CI) throws "Failed to load external module
  // pino-xxxx" on first import of `src/lib/logger.ts`, crashing every route
  // that logs — including /api/v1/auth/login and /api/v1/auth/refresh.
  serverExternalPackages: ["pino", "pino-pretty"],
  turbopack: {
    root: REPO_ROOT,
  },
  async redirects() {
    return [
      // Anonymous entry point is /login. Once auth lands (TL-13), the auth
      // context redirects authenticated users to /work-orders/ongoing per
      // AC-15.01. The multipart upload limit lives on its own route handler
      // (`/api/v1/work-orders/[id]/attachments`) and is enforced per-request,
      // not at the framework level.
      { source: "/", destination: "/login", permanent: false },
    ];
  },
};

export default nextConfig;
