/**
 * Docker healthcheck script.
 *
 * Runs inside the container via `bun dist/db/../healthcheck.js` (bundled at
 * build time). Exits 0 when the app responds 2xx on /api/v1/health, 1
 * otherwise — which is exactly what Docker's HEALTHCHECK directive expects.
 */

export {};

const url = "http://127.0.0.1:3000/api/v1/health";
const key = process.env.HEALTH_ACCESS_KEY ?? "";

try {
  const res = await fetch(url, {
    headers: { "X-Health-Access-Key": key },
  });
  process.exit(res.ok ? 0 : 1);
} catch {
  process.exit(1);
}
