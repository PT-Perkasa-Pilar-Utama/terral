import { withRbac } from "@/middleware/rbac";
import { summaryCountsHandler } from "@/modules/work-orders/summary-counts/summary-counts.handler";

/**
 * Summary counts of work orders by status (ongoing and ready_to_process)
 * @tag work-orders
 * @response WorkOrderSummaryCountsResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], summaryCountsHandler);
