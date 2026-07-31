import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesImportHandler } from "@/modules/master-data/travel-allowance-rates-import/travel-allowance-rates-import.handler";

/**
 * Uang Jalan — import list from Excel (Super Admin only)
 * @tag master-data
 * @body TravelAllowanceRatesImportRequest
 * @response TravelAllowanceRatesImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], travelAllowanceRatesImportHandler);
