import type { AggregateHealthResponse } from "./aggregate.schema";
import { probeDb, probeRedis, probeS3 } from "../probe/probe.service";
import { config } from "@/lib/config";

// Aggregates the live per-component probes. The overall `status` is the
// worst of the components in the order ok < degraded < down.

type ComponentStatus = "ok" | "degraded" | "down";

const RANK: Record<ComponentStatus, number> = { ok: 0, degraded: 1, down: 2 };

function worst(...statuses: ComponentStatus[]): ComponentStatus {
  return statuses.reduce<ComponentStatus>(
    (acc, current) => (RANK[current] > RANK[acc] ? current : acc),
    "ok",
  );
}

// Helper to lazily load package version
let cachedVersion: string | null = null;
async function getVersion(): Promise<string> {
  if (cachedVersion !== null) return cachedVersion;
  const pkg = await Bun.file("package.json").json();
  const version = (pkg as { version?: string }).version ?? "0.0.0";
  cachedVersion = version;
  return version;
}

export async function aggregateHealthService(): Promise<AggregateHealthResponse> {
  const [db, redis, s3] = await Promise.all([probeDb(), probeRedis(), probeS3()]);

  // Map probe results to dependency status strings
  const depStatus = {
    db: db.success ? "connected" : "unreachable",
    redis: redis.success ? "connected" : "unreachable",
    s3: s3.success ? "reachable" : "unreachable",
  } as const;

  // Service statuses derived from dependency health
  const serviceStatus = {
    auth: db.success && redis.success ? "ok" : "degraded",
    work_orders: db.success && redis.success ? "ok" : "degraded",
    audit: db.success ? "ok" : "degraded",
    storage: s3.success ? "ok" : "degraded",
    documents: db.success ? "ok" : "degraded",
    master_data: db.success && redis.success ? "ok" : "degraded",
    health: "ok",
  } as const;

  const overall: ComponentStatus = worst(
    depStatus.db === "connected" ? "ok" : "degraded",
    depStatus.redis === "connected" ? "ok" : "degraded",
    depStatus.s3 === "reachable" ? "ok" : "degraded",
    serviceStatus.auth,
    serviceStatus.work_orders,
    serviceStatus.audit,
    serviceStatus.storage,
    serviceStatus.documents,
    serviceStatus.master_data,
  );

  const version = await getVersion();
  const now = new Date().toISOString();

  return {
    success: true,
    data: {
      status: overall === "ok" ? "ok" : "degraded",
      app_env: config.APP_ENV,
      version,
      time: now,
      dependencies: depStatus,
      services: serviceStatus,
    },
  };
}
