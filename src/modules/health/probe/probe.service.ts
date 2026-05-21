// Live infrastructure probes. Each check function is the cheapest real call
// we have on each dependency. Failures surface as `up: false` so callers can
// decide the response shape. Probes never throw — they always resolve.

import { RedisClient, S3Client } from "bun";
import { sql as drizzleSql } from "drizzle-orm";
import { config } from "@/lib/config";
import type {
  DbProbeResponse,
  RedisProbeResponse,
  S3ProbeResponse,
  ServicesProbeResponse,
} from "./probe.schema";

// ── Internal check types ─────────────────────────────────────────────────

type CheckResult = { up: boolean; latencyMs: number; message?: string };

function elapsedMs(startedAt: number): number {
  return Math.round(performance.now() - startedAt);
}

function describe(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "unknown error";
}

// ── Internal check functions (used by aggregate and public probes) ────────

/**
 * Verifies Postgres connectivity by running `SELECT 1`.
 * Lazy-imports `@/db/client` so a missing DATABASE_URL surfaces as
 * `up: false` rather than crashing at module-load time.
 */
export async function checkDb(): Promise<CheckResult> {
  const startedAt = performance.now();
  try {
    const { db } = await import("@/db/client");
    await db.execute(drizzleSql`SELECT 1`);
    return { up: true, latencyMs: elapsedMs(startedAt) };
  } catch (err) {
    return { up: false, latencyMs: elapsedMs(startedAt), message: describe(err) };
  }
}

/** Verifies Redis connectivity with a PING → PONG round-trip. */
export async function checkRedis(): Promise<CheckResult> {
  const startedAt = performance.now();
  const client = new RedisClient(config.REDIS_URL, { connectionTimeout: 500 });
  try {
    const reply = await client.ping();
    if (reply !== "PONG") {
      return {
        up: false,
        latencyMs: elapsedMs(startedAt),
        message: `unexpected ping reply: ${reply}`,
      };
    }
    return { up: true, latencyMs: elapsedMs(startedAt) };
  } catch (err) {
    return { up: false, latencyMs: elapsedMs(startedAt), message: describe(err) };
  } finally {
    client.close();
  }
}

/**
 * Verifies S3 bucket reachability. A NoSuchKey / 404 from a HEAD on the
 * probe key is still a successful round-trip — the bucket itself is reachable.
 */
export async function checkS3(): Promise<CheckResult> {
  const startedAt = performance.now();
  try {
    const client = new S3Client({
      accessKeyId: config.S3_ACCESS_KEY,
      secretAccessKey: config.S3_SECRET_KEY,
      region: config.S3_REGION,
      bucket: config.S3_BUCKET,
    });
    const probeKey = `${config.S3_BUCKET_PREFIX}.health-probe`;
    try {
      await client.file(probeKey).stat();
    } catch (err) {
      if (err instanceof Error && /NoSuchKey|NotFound|404/i.test(err.message)) {
        return { up: true, latencyMs: elapsedMs(startedAt) };
      }
      throw err;
    }
    return { up: true, latencyMs: elapsedMs(startedAt) };
  } catch (err) {
    return { up: false, latencyMs: elapsedMs(startedAt), message: describe(err) };
  }
}

// ── Public probe functions (called by individual route handlers) ──────────

export async function probeDb(): Promise<DbProbeResponse> {
  const result = await checkDb();
  if (result.up) {
    return { success: true, data: { status: "connected", latency_ms: result.latencyMs } };
  }
  return {
    success: false,
    error: { code: "DB_UNREACHABLE", message: result.message ?? "Postgres unreachable" },
  };
}

export async function probeRedis(): Promise<RedisProbeResponse> {
  const result = await checkRedis();
  if (result.up) {
    return { success: true, data: { status: "connected", latency_ms: result.latencyMs } };
  }
  return {
    success: false,
    error: { code: "REDIS_UNREACHABLE", message: result.message ?? "Redis unreachable" },
  };
}

export async function probeS3(): Promise<S3ProbeResponse> {
  const result = await checkS3();
  if (result.up) {
    return {
      success: true,
      data: {
        status: "reachable",
        bucket: config.S3_BUCKET,
        prefix: config.S3_BUCKET_PREFIX,
      },
    };
  }
  return {
    success: false,
    error: { code: "S3_UNREACHABLE", message: result.message ?? "S3 unreachable" },
  };
}

export async function probeServices(): Promise<ServicesProbeResponse> {
  const [db, redis, s3] = await Promise.all([checkDb(), checkRedis(), checkS3()]);
  const ok = (up: boolean): "ok" | "degraded" => (up ? "ok" : "degraded");
  return {
    success: true,
    data: {
      auth: { status: ok(db.up && redis.up) },
      work_orders: { status: ok(db.up && redis.up) },
      audit: { status: ok(db.up) },
      storage: { status: ok(s3.up) },
      documents: { status: ok(db.up) },
      master_data: { status: ok(db.up && redis.up) },
      health: { status: "ok" },
    },
  };
}
