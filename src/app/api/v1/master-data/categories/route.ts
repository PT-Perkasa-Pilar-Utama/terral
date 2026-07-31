import { withRbac } from "@/middleware/rbac";
import { categoriesListHandler } from "@/modules/master-data/categories-list/categories-list.handler";
import { categoriesCreateHandler } from "@/modules/master-data/categories-create/categories-create.handler";

/**
 * Manajemen Kategori — list categories filtered by type
 * @tag master-data
 * @response categoriesListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], categoriesListHandler);

/**
 * Tambah Kategori Baru
 * @tag master-data
 * @body categoriesCreateRequest
 * @response categoriesCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], categoriesCreateHandler);
