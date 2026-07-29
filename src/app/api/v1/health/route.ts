import { aggregateHealthHandler } from "@/modules/health/aggregate/aggregate.handler";
import { withHealthAuth } from "@/middleware/rbac";

/**
 * Aggregate health (DB, Redis, S3, services)
 * @tag health
 * @response AggregateHealthResponse
 * @openapi
 */
export const GET = withHealthAuth(aggregateHealthHandler);
