import { dbProbeHandler } from "@/modules/health/probe/probe.handler";

/**
 * PostgreSQL health probe
 * @tag health
 * @response ComponentHealthResponse
 * @openapi
 */
export const GET = dbProbeHandler;
