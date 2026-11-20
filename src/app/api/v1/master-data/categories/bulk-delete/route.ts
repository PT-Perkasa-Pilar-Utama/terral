import { withRbac } from "@/middleware/rbac";
import { categoriesBulkDeleteHandler } from "@/modules/master-data/categories-bulk-delete/categories-bulk-delete.handler";

/**
 * Kategori — bulk delete (Super Admin only)
 * @tag master-data
 * @body categoriesBulkDeleteRequest
 * @response categoriesBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], categoriesBulkDeleteHandler);
