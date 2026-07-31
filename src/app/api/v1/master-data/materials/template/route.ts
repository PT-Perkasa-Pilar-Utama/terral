import { withRbac } from "@/middleware/rbac";
import { materialsTemplateHandler } from "@/modules/master-data/materials-template/materials-template.handler";

/**
 * Material — download Excel import template (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], materialsTemplateHandler);
