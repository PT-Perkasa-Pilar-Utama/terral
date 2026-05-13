import { withRbac } from "@/middleware/rbac";
import { locationsListHandler } from "@/modules/master-data/locations-list/locations-list.handler";

/**
 * Lokasi — autocomplete + list
 * @tag master-data
 * @response locationsListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], locationsListHandler);

import { locationsCreateHandler } from "@/modules/master-data/locations-create/locations-create.handler";

/**
 * Lokasi — create (Super Admin only)
 * @tag master-data
 * @body locationsCreateRequest
 * @response locationsCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], locationsCreateHandler);
