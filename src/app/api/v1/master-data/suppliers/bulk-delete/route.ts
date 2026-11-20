import { withRbac } from "@/middleware/rbac";
import { suppliersBulkDeleteHandler } from "@/modules/master-data/suppliers-bulk-delete/suppliers-bulk-delete.handler";

/**
 * Supplier — bulk delete (Super Admin only)
 * @tag master-data
 * @body suppliersBulkDeleteRequest
 * @response suppliersBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], suppliersBulkDeleteHandler);
