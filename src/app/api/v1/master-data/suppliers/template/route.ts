import { withRbac } from "@/middleware/rbac";
import { suppliersTemplateHandler } from "@/modules/master-data/suppliers-template/suppliers-template.handler";

/**
 * Pemasok — download Excel template (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], suppliersTemplateHandler);
