import { withRbac } from "@/middleware/rbac";
import { driversUpdateHandler } from "@/modules/master-data/drivers-update/drivers-update.handler";

/**
 * Sopir — update (Super Admin only)
 * @tag master-data
 * @body driversUpdateRequest
 * @response driversUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], driversUpdateHandler);

import { driversDeleteHandler } from "@/modules/master-data/drivers-delete/drivers-delete.handler";

/**
 * Sopir — soft delete (is_active = false)
 * @tag master-data
 * @response driversDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], driversDeleteHandler);
