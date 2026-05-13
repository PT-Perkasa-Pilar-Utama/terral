import { withRbac } from "@/middleware/rbac";
import { driversListHandler } from "@/modules/master-data/drivers-list/drivers-list.handler";

/**
 * Sopir — autocomplete + list
 * @tag master-data
 * @response driversListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], driversListHandler);

import { driversCreateHandler } from "@/modules/master-data/drivers-create/drivers-create.handler";

/**
 * Sopir — create (Super Admin only)
 * @tag master-data
 * @body driversCreateRequest
 * @response driversCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], driversCreateHandler);
