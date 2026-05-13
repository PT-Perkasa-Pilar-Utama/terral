import type { ComponentHealthResponse, ServicesProbeResponse } from "./probe.schema";

const okComponent = (): ComponentHealthResponse => ({
  success: true,
  data: { status: "ok", latency_ms: 1 },
});

export const probeDb = okComponent;
export const probeRedis = okComponent;
export const probeS3 = okComponent;

export function probeServices(): ServicesProbeResponse {
  return {
    success: true,
    data: [
      { module: "auth", status: "ok" },
      { module: "work-orders", status: "ok" },
      { module: "audit", status: "ok" },
      { module: "storage", status: "ok" },
      { module: "documents", status: "ok" },
      { module: "master-data", status: "ok" },
      { module: "health", status: "ok" },
    ],
  };
}
