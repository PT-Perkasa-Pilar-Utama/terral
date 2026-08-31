import { s3ProbeHandler } from "@/modules/health/probe/probe.handler";
import { withHealthAuth } from "@/middleware/rbac";

/**
 * S3 health probe
 * @tag health
 * @response S3ProbeResponse
 * @openapi
 */
export const GET = withHealthAuth(s3ProbeHandler);
