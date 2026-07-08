import { withRbac } from "@/middleware/rbac";
import { suppliersUpdateHandler } from "@/modules/master-data/suppliers-update/suppliers-update.handler";

/**
 * Pemasok — update (Super Admin only)
 * @tag master-data
 * @body suppliersUpdateRequest
 * @response suppliersUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], suppliersUpdateHandler);

import { suppliersDeleteHandler } from "@/modules/master-data/suppliers-delete/suppliers-delete.handler";

/**
 * Pemasok — soft delete (is_active = false)
 * @tag master-data
 * @response suppliersDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], suppliersDeleteHandler);
