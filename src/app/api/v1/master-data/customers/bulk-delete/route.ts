import { withRbac } from "@/middleware/rbac";
import { customersBulkDeleteHandler } from "@/modules/master-data/customers-bulk-delete/customers-bulk-delete.handler";

/**
 * Pelanggan — bulk delete (Super Admin only)
 * @tag master-data
 * @body customersBulkDeleteRequest
 * @response customersBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], customersBulkDeleteHandler);
