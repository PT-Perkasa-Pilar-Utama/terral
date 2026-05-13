import { withRbac } from "@/middleware/rbac";
import { additionalTravelAllowanceHandler } from "@/modules/work-orders/additional-travel-allowance/additional-travel-allowance.handler";

/**
 * "Uang Jalan Tambahan" — Super Admin only (AC-05.01)
 * @tag work-orders
 * @body AdditionalAllowanceRequest
 * @response AdditionalAllowanceResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], additionalTravelAllowanceHandler);
