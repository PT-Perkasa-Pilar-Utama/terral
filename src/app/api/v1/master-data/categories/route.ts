import { withRbac } from "@/middleware/rbac";
import { categoriesListHandler } from "@/modules/master-data/categories-list/categories-list.handler";

/**
 * Manajemen Kategori — list categories filtered by type
 * @tag master-data
 * @response categoriesListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], categoriesListHandler);
