import { withRbac } from "@/middleware/rbac";
import { vehiclesTemplateHandler } from "@/modules/master-data/vehicles-template/vehicles-template.handler";

/**
 * Kendaraan — download Excel template (Super Admin only)
 * @tag master-data
 * @body VehiclesTemplateRequest
 * @response VehiclesTemplateResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], vehiclesTemplateHandler);
