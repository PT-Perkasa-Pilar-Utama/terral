import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesExportHandler } from "@/modules/master-data/travel-allowance-rates-export/travel-allowance-rates-export.handler";

/**
 * Uang Jalan — export active travel allowance rates to Excel (Super Admin only)
 * @tag master-data
 * @body TravelAllowanceRatesExportRequest
 * @response TravelAllowanceRatesExportResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], travelAllowanceRatesExportHandler);
