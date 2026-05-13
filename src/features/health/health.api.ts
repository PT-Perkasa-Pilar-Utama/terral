// Model layer for the Super Admin health monitor. One typed fetch per
// `/api/v1/health*` endpoint; the presenter composes them into a single poll.
import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { AggregateHealthResponse } from "@/modules/health/aggregate/aggregate.schema";
import type {
  ComponentHealthResponse,
  ServicesProbeResponse,
} from "@/modules/health/probe/probe.schema";

export type AggregateHealthData = AggregateHealthResponse["data"];
export type ComponentHealthData = ComponentHealthResponse["data"];
export type ServicesProbeData = ServicesProbeResponse["data"];

export function fetchAggregateHealth(): Promise<ApiResult<AggregateHealthData>> {
  return apiFetch<AggregateHealthData>("/health");
}

export function fetchComponentHealth(
  component: "db" | "redis" | "s3",
): Promise<ApiResult<ComponentHealthData>> {
  return apiFetch<ComponentHealthData>(`/health/${component}`);
}

export function fetchServicesProbe(): Promise<ApiResult<ServicesProbeData>> {
  return apiFetch<ServicesProbeData>("/health/services");
}
