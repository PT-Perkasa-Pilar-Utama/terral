// Live infrastructure probes. Each component is checked with the cheapest
// real call we have on it; failures surface as `status: "down"` with the
// underlying error message so the Super Admin monitor can show what broke.
// Probes never throw — they always resolve a 200 envelope whose `status`
// enum carries the verdict.

import { Redis } from "ioredis";
import { S3Client } from "bun";
import { sql as drizzleSql } from "drizzle-orm";
import { config } from "@/lib/config";
import type { ComponentHealthResponse, ServicesProbeResponse } from "./probe.schema";

type ComponentStatus = "ok" | "degraded" | "down";

function buildResponse(
  status: ComponentStatus,
  latencyMs: number,
  message?: string,
): ComponentHealthResponse {
  const data: ComponentHealthResponse["data"] =
    message !== undefined
      ? { status, latency_ms: latencyMs, message }
      : { status, latency_ms: latencyMs };
  return { success: true, data };
}

function elapsedMs(startedAt: number): number {
  return Math.round(performance.now() - startedAt);
}

function describe(err: unknown): string {
  if (err instanceof Error) return err.message;
  return "unknown error";
}

export async function probeDb(): Promise<ComponentHealthResponse> {
  const startedAt = performance.now();
  try {
    // Lazy import so a missing DATABASE_URL surfaces as `status: "down"`
    // instead of crashing the route at module-load time.
    const { db } = await import("@/db/client");
    await db.execute(drizzleSql`SELECT 1`);
    return buildResponse("ok", elapsedMs(startedAt));
  } catch (err) {
    return buildResponse("down", elapsedMs(startedAt), describe(err));
  }
}

export async function probeRedis(): Promise<ComponentHealthResponse> {
  const startedAt = performance.now();
  const client = new Redis(config.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
  });
  // ioredis emits `error` whenever a socket fails. We surface that as
  // `status: "down"` via the try/catch below, so the noop handler here only
  // exists to keep the event from bubbling to the process as "unhandled".
  client.on("error", () => {});
  try {
    await client.connect();
    const reply = await client.ping();
    if (reply !== "PONG") {
      return buildResponse("degraded", elapsedMs(startedAt), `unexpected ping reply: ${reply}`);
    }
    return buildResponse("ok", elapsedMs(startedAt));
  } catch (err) {
    return buildResponse("down", elapsedMs(startedAt), describe(err));
  } finally {
    client.disconnect();
  }
}

export async function probeS3(): Promise<ComponentHealthResponse> {
  const startedAt = performance.now();
  try {
    const client = new S3Client({
      accessKeyId: config.S3_ACCESS_KEY,
      secretAccessKey: config.S3_SECRET_KEY,
      region: config.S3_REGION,
      bucket: config.S3_BUCKET,
    });
    // HEAD against a known probe key. A NoSuchKey response is a successful
    // round-trip — bucket is reachable. Auth or network errors throw.
    const probeKey = `${config.S3_BUCKET_PREFIX}.health-probe`;
    try {
      await client.file(probeKey).stat();
    } catch (err) {
      if (err instanceof Error && /NoSuchKey|NotFound|404/i.test(err.message)) {
        return buildResponse("ok", elapsedMs(startedAt));
      }
      throw err;
    }
    return buildResponse("ok", elapsedMs(startedAt));
  } catch (err) {
    return buildResponse("down", elapsedMs(startedAt), describe(err));
  }
}

export async function probeServices(): Promise<ServicesProbeResponse> {
  // Aggregate the infra probes into per-module verdicts. A module is `ok`
  // when every dependency it actually uses is `ok`, `down` otherwise.
  const [dbResult, redisResult, s3Result] = await Promise.all([probeDb(), probeRedis(), probeS3()]);
  const dbDown = dbResult.data.status === "down";
  const redisDown = redisResult.data.status === "down";
  const s3Down = s3Result.data.status === "down";
  const downIfAny = (...flags: boolean[]): ComponentStatus => (flags.some(Boolean) ? "down" : "ok");
  return {
    success: true,
    data: [
      { module: "auth", status: downIfAny(dbDown, redisDown) },
      { module: "work-orders", status: downIfAny(dbDown, redisDown) },
      { module: "audit", status: downIfAny(dbDown) },
      { module: "storage", status: downIfAny(s3Down) },
      { module: "documents", status: downIfAny(dbDown) },
      { module: "master-data", status: downIfAny(dbDown, redisDown) },
      { module: "health", status: "ok" },
    ],
  };
}
