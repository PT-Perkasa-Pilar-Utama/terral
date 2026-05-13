import { aggregateHealthHandler } from "@/modules/health/aggregate/aggregate.handler";

/**
 * Aggregate health (DB, Redis, S3, services)
 * @tag health
 * @response AggregateHealthResponse
 * @openapi
 */
export const GET = aggregateHealthHandler;
