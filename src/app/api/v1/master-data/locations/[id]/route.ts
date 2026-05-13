import { withRbac } from "@/middleware/rbac";
import { locationsUpdateHandler } from "@/modules/master-data/locations-update/locations-update.handler";

/**
 * Lokasi — update (Super Admin only)
 * @tag master-data
 * @body locationsUpdateRequest
 * @response locationsUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], locationsUpdateHandler);

import { locationsDeleteHandler } from "@/modules/master-data/locations-delete/locations-delete.handler";

/**
 * Lokasi — soft delete (is_active = false)
 * @tag master-data
 * @response locationsDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], locationsDeleteHandler);
