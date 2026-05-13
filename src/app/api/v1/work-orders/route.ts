import { withRbac } from "@/middleware/rbac";
import { listHandler } from "@/modules/work-orders/list/list.handler";

/**
 * List SPK with status + filters + pagination
 * @tag work-orders
 * @response WorkOrderListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], listHandler);

import { createHandler } from "@/modules/work-orders/create/create.handler";

/**
 * Kirim of "Create SPK" (Fieldman 1 only)
 * @tag work-orders
 * @body CreateWorkOrderRequest
 * @response CreateWorkOrderResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_1"], createHandler);
