import { withRbac } from "@/middleware/rbac";
import { materialsBulkDeleteHandler } from "@/modules/master-data/materials-bulk-delete/materials-bulk-delete.handler";

/**
 * Material — bulk delete (Super Admin only)
 * @tag master-data
 * @body materialsBulkDeleteRequest
 * @response materialsBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], materialsBulkDeleteHandler);
