import { withRbac } from "@/middleware/rbac";
import { categoriesImportHandler } from "@/modules/master-data/categories-import/categories-import.handler";

/**
 * Kategori — import list from Excel (Super Admin only)
 * @tag master-data
 * @body CategoriesImportRequest
 * @response CategoriesImportResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], categoriesImportHandler);
