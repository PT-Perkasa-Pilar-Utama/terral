import { withRbac } from "@/middleware/rbac";
import { driversBulkDeleteHandler } from "@/modules/master-data/drivers-bulk-delete/drivers-bulk-delete.handler";

/**
 * Sopir — bulk delete (Super Admin only)
 * @tag master-data
 * @body driversBulkDeleteRequest
 * @response driversBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], driversBulkDeleteHandler);
