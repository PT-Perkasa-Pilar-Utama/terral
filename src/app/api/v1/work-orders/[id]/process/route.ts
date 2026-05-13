import { withRbac } from "@/middleware/rbac";
import { processHandler } from "@/modules/work-orders/process/process.handler";

/**
 * Final "Kirim" — ready_to_process → done; assigns display_number (AC-09.06, AC-09.09)
 * @tag work-orders
 * @body ProcessWorkOrderRequest
 * @response ProcessWorkOrderResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["fieldman_2"], processHandler);
