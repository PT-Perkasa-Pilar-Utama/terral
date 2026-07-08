import { withRbac } from "@/middleware/rbac";
import { categoriesTemplateHandler } from "@/modules/master-data/categories-template/categories-template.handler";

/**
 * Kategori — download Excel import template (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], categoriesTemplateHandler);
