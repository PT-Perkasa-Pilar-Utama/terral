import { dbProbeHandler } from "@/modules/health/probe/probe.handler";
import { withHealthAuth } from "@/middleware/rbac";

/**
 * PostgreSQL health probe
 * @tag health
 * @response DbProbeResponse
 * @openapi
 */
export const GET = withHealthAuth(dbProbeHandler);
