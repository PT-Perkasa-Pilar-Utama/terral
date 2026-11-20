import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesBulkDeleteHandler } from "@/modules/master-data/travel-allowance-rates-bulk-delete/travel-allowance-rates-bulk-delete.handler";

/**
 * Tarif Uang Jalan — bulk delete (Super Admin only)
 * @tag master-data
 * @body travelAllowanceRatesBulkDeleteRequest
 * @response travelAllowanceRatesBulkDeleteResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], travelAllowanceRatesBulkDeleteHandler);
