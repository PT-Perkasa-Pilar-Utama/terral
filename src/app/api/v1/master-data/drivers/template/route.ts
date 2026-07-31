import { withRbac } from "@/middleware/rbac";
import { driversTemplateHandler } from "@/modules/master-data/drivers-template/drivers-template.handler";

/**
 * Sopir — download Excel template (Super Admin only)
 * @tag master-data
 * @body DriversTemplateRequest
 * @response DriversTemplateResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], driversTemplateHandler);
