import { redisProbeHandler } from "@/modules/health/probe/probe.handler";

/**
 * Redis health probe
 * @tag health
 * @response RedisProbeResponse
 * @openapi
 */
export const GET = redisProbeHandler;
