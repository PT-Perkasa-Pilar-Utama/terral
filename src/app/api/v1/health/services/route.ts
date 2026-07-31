import { servicesProbeHandler } from "@/modules/health/probe/probe.handler";
import { withHealthAuth } from "@/middleware/rbac";

/**
 * Per-module health
 * @tag health
 * @response ServicesProbeResponse
 * @openapi
 */
export const GET = withHealthAuth(servicesProbeHandler);
