import type { AggregateHealthResponse } from "./aggregate.schema";
import { probeDb, probeRedis, probeS3, probeServices } from "../probe/probe.service";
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
  const [db, redis, s3, services] = await Promise.all([
    probeDb(),
    probeRedis(),
    probeS3(),
    probeServices(),
  ]);

  // Map probe results to dependency status strings
  const depStatus = {
    db: db.success ? "connected" : "unreachable",
    redis: redis.success ? "connected" : "unreachable",
    s3: s3.success ? "reachable" : "unreachable",
  } as const;

  // Service statuses derived from real module probes
  const serviceStatus = {
    auth: services.data.auth.status,
    work_orders: services.data.work_orders.status,
    audit: services.data.audit.status,
    storage: services.data.storage.status,
    documents: services.data.documents.status,
    master_data: services.data.master_data.status,
    health: services.data.health.status,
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
