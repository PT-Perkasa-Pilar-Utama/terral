// Model layer for the Super Admin health monitor. One typed fetch per
// `/api/v1/health*` endpoint; the presenter composes them into a single poll.
import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { AggregateHealthResponse } from "@/modules/health/aggregate/aggregate.schema";
import type { ServicesProbeResponse } from "@/modules/health/probe/probe.schema";

export type AggregateHealthData = AggregateHealthResponse["data"];

// For individual component probes the API may return a success or error
// envelope. The presenter normalises this into a display-friendly shape.
export type ComponentProbeData = { ok: true; latency_ms: number } | { ok: false; message: string };

export type ServicesProbeData = ServicesProbeResponse["data"];

export function fetchAggregateHealth(): Promise<ApiResult<AggregateHealthData>> {
  return apiFetch<AggregateHealthData>("/health");
}

export async function fetchComponentHealth(
  component: "db" | "redis" | "s3",
): Promise<ComponentProbeData> {
  const raw = await apiFetch<{
    status: string;
    latency_ms?: number;
    bucket?: string;
    prefix?: string;
  }>(`/health/${component}`);
  if (raw.ok) {
    return { ok: true, latency_ms: raw.data.latency_ms ?? 0 };
  }
  return { ok: false, message: raw.error.message };
}

export function fetchServicesProbe(): Promise<ApiResult<ServicesProbeData>> {
  return apiFetch<ServicesProbeData>("/health/services");
}
