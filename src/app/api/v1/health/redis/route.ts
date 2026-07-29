import { redisProbeHandler } from "@/modules/health/probe/probe.handler";
import { withHealthAuth } from "@/middleware/rbac";

/**
 * Redis health probe
 * @tag health
 * @response RedisProbeResponse
 * @openapi
 */
export const GET = withHealthAuth(redisProbeHandler);
