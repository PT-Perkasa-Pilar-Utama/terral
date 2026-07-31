import { withRbac } from "@/middleware/rbac";
import { locationsTemplateHandler } from "@/modules/master-data/locations-template/locations-template.handler";

/**
 * Lokasi — download Excel template (Super Admin only)
 * @tag master-data
 * @body LocationsTemplateRequest
 * @response LocationsTemplateResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], locationsTemplateHandler);
