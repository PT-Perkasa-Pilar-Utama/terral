import { servicesProbeHandler } from "@/modules/health/probe/probe.handler";

/**
 * Per-module health
 * @tag health
 * @response ServicesProbeResponse
 * @openapi
 */
export const GET = servicesProbeHandler;
