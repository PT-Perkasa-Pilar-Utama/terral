import { withRbac } from "@/middleware/rbac";
import { detailHandler } from "@/modules/work-orders/detail/detail.handler";

/**
 * Get SPK detail (Section I + voucher + redemption history)
 * @tag work-orders
 * @response WorkOrderDetailResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], detailHandler);

import { updateHandler } from "@/modules/work-orders/update/update.handler";

/**
 * Kirim of "Edit SPK" — partial patch; role+status scoped
 * @tag work-orders
 * @body UpdateWorkOrderRequest
 * @response UpdateWorkOrderResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["fieldman_1", "fieldman_2", "super_admin"], updateHandler);
