import { withRbac } from "@/middleware/rbac";
import { attachmentsDeleteHandler } from "@/modules/work-orders/attachments-delete/attachments-delete.handler";

/**
 * Soft-delete lampiran (Others category only)
 * @tag work-orders
 * @response AttachmentsDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["fieldman_2", "super_admin"], attachmentsDeleteHandler);
