import { withRbac } from "@/middleware/rbac";
import { checkDuplicateHandler } from "@/modules/work-orders/check-duplicate/check-duplicate.handler";

/**
 * Check delivery note number and delivery order number duplicates
 * @tag work-orders
 * @body CheckDuplicateRequest
 * @response CheckDuplicateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_1", "fieldman_2", "super_admin"], checkDuplicateHandler);
