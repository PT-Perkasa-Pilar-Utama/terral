import { withRbac } from "@/middleware/rbac";
import { categoriesUpdateHandler } from "@/modules/master-data/categories-update/categories-update.handler";
import { categoriesDeleteHandler } from "@/modules/master-data/categories-delete/categories-delete.handler";

/**
 * Kategori — update (Super Admin only)
 * @tag master-data
 * @body categoriesUpdateRequest
 * @response categoriesUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], categoriesUpdateHandler);

/**
 * Kategori — soft delete (is_active = false)
 * @tag master-data
 * @response categoriesDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], categoriesDeleteHandler);
