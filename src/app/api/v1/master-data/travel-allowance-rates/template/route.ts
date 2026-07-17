import { withRbac } from "@/middleware/rbac";
import { travelAllowanceRatesTemplateHandler } from "@/modules/master-data/travel-allowance-rates-template/travel-allowance-rates-template.handler";

/**
 * Uang Jalan — download Excel template (Super Admin only)
 * @tag master-data
 * @body TravelAllowanceRatesTemplateRequest
 * @response TravelAllowanceRatesTemplateResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], travelAllowanceRatesTemplateHandler);
