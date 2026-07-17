import { withRbac } from "@/middleware/rbac";
import { categoriesExportHandler } from "@/modules/master-data/categories-export/categories-export.handler";

/**
 * Kategori — export all active records to Excel (Super Admin only)
 * @tag master-data
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], categoriesExportHandler);
