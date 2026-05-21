import { s3ProbeHandler } from "@/modules/health/probe/probe.handler";

/**
 * S3 health probe
 * @tag health
 * @response S3ProbeResponse
 * @openapi
 */
export const GET = s3ProbeHandler;
