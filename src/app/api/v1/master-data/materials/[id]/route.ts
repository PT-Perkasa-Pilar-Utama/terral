import { withRbac } from "@/middleware/rbac";
import { materialsUpdateHandler } from "@/modules/master-data/materials-update/materials-update.handler";

/**
 * Material — update (Super Admin only)
 * @tag master-data
 * @body materialsUpdateRequest
 * @response materialsUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], materialsUpdateHandler);

import { materialsDeleteHandler } from "@/modules/master-data/materials-delete/materials-delete.handler";

/**
 * Material — soft delete (is_active = false)
 * @tag master-data
 * @response materialsDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], materialsDeleteHandler);
