import { withRbac } from "@/middleware/rbac";
import { submitHandler } from "@/modules/work-orders/submit/submit.handler";

/**
 * "Selesai" — ongoing → ready_to_process (AC-06.01)
 * @tag work-orders
 * @response SubmitWorkOrderResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_2"], submitHandler);
