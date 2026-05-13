import { withRbac } from "@/middleware/rbac";
import { vehiclesListHandler } from "@/modules/master-data/vehicles-list/vehicles-list.handler";

/**
 * Kendaraan — autocomplete + list
 * @tag master-data
 * @response vehiclesListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], vehiclesListHandler);

import { vehiclesCreateHandler } from "@/modules/master-data/vehicles-create/vehicles-create.handler";

/**
 * Kendaraan — create (Super Admin only)
 * @tag master-data
 * @body vehiclesCreateRequest
 * @response vehiclesCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], vehiclesCreateHandler);
