import type { AggregateHealthResponse } from "./aggregate.schema";

// Sprint-0: hardcoded healthy aggregate. Real implementation calls each
// module's probe() and aggregates the worst status (BE-S1-14, technical-specs
// §5.10.8).
export function aggregateHealthService(): AggregateHealthResponse {
  return {
    success: true,
    data: {
      status: "ok",
      components: {
        db: { status: "ok", latency_ms: 1 },
        redis: { status: "ok", latency_ms: 1 },
        s3: { status: "ok", latency_ms: 1 },
        services: { status: "ok" },
      },
    },
  };
}
