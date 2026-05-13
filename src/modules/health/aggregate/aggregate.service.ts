import type { AggregateHealthResponse } from "./aggregate.schema";
import { probeDb, probeRedis, probeS3 } from "../probe/probe.service";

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

export async function aggregateHealthService(): Promise<AggregateHealthResponse> {
  const [db, redis, s3] = await Promise.all([probeDb(), probeRedis(), probeS3()]);
  const services: ComponentStatus = worst(db.data.status, redis.data.status, s3.data.status);
  return {
    success: true,
    data: {
      status: worst(db.data.status, redis.data.status, s3.data.status, services),
      components: {
        db: db.data,
        redis: redis.data,
        s3: s3.data,
        services: { status: services },
      },
    },
  };
}
