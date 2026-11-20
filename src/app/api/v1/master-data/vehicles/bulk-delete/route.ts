import { withRbac } from "@/middleware/rbac";
import { vehiclesBulkDeleteHandler } from "@/modules/master-data/vehicles-bulk-delete/vehicles-bulk-delete.handler";

/**
 * Kendaraan — bulk delete (Super Admin only)
 * @tag master-data
 * @body vehiclesBulkDeleteRequest
 * @response vehiclesBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], vehiclesBulkDeleteHandler);
