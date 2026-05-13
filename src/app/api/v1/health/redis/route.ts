import { redisProbeHandler } from "@/modules/health/probe/probe.handler";

/**
 * Redis health probe
 * @tag health
 * @response ComponentHealthResponse
 * @openapi
 */
export const GET = redisProbeHandler;
