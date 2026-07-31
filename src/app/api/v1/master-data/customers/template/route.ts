import { withRbac } from "@/middleware/rbac";
import { customersTemplateHandler } from "@/modules/master-data/customers-template/customers-template.handler";

/**
 * Pelanggan — download Excel import template (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], customersTemplateHandler);
