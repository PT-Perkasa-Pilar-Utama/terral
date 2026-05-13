import { withRbac } from "@/middleware/rbac";
import { vehiclesUpdateHandler } from "@/modules/master-data/vehicles-update/vehicles-update.handler";

/**
 * Kendaraan — update (Super Admin only)
 * @tag master-data
 * @body vehiclesUpdateRequest
 * @response vehiclesUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], vehiclesUpdateHandler);

import { vehiclesDeleteHandler } from "@/modules/master-data/vehicles-delete/vehicles-delete.handler";

/**
 * Kendaraan — soft delete (is_active = false)
 * @tag master-data
 * @response vehiclesDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], vehiclesDeleteHandler);
