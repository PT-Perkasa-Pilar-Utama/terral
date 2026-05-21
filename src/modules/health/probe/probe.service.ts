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
import { probeAuthModule } from "@/modules/auth/auth.probe";
import { probeWorkOrdersModule } from "@/modules/work-orders/work-orders.probe";
import { probeAuditModule } from "@/modules/audit/audit.probe";
import { probeStorageModule } from "@/modules/storage/storage.probe";
import { probeDocumentsModule } from "@/modules/documents/documents.probe";
import { probeMasterDataModule } from "@/modules/master-data/master-data.probe";
import { probeHealthModule } from "@/modules/health/health.probe";

// ── Internal check types ─────────────────────────────────────────────────

type CheckResult = { up: boolean; latencyMs: number; message?: string };

function elapsedMs(startedAt: number): number {
  return Math.round(performance.now() - startedAt);
}

function describe(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "unknown error";
}

const PROBE_TIMEOUT_MS = 200;

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);
  });

  try {
    const res = await Promise.race([promise, timeoutPromise]);
    return res;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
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
    await withTimeout(
      db.execute(drizzleSql`SELECT 1`),
      PROBE_TIMEOUT_MS,
      "Postgres query timed out",
    );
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
    const reply = await withTimeout(client.ping(), PROBE_TIMEOUT_MS, "Redis ping timed out");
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
    await client.list({ prefix: config.S3_BUCKET_PREFIX, maxKeys: 1 });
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
  const [auth, workOrders, audit, storage, documents, masterData, health] = await Promise.all([
    probeAuthModule(),
    probeWorkOrdersModule(),
    probeAuditModule(),
    probeStorageModule(),
    probeDocumentsModule(),
    probeMasterDataModule(),
    probeHealthModule(),
  ]);

  return {
    success: true,
    data: {
      auth,
      work_orders: workOrders,
      audit,
      storage,
      documents,
      master_data: masterData,
      health,
    },
  };
}
