import { withRbac } from "@/middleware/rbac";
import { materialsListHandler } from "@/modules/master-data/materials-list/materials-list.handler";

/**
 * Material — autocomplete + list
 * @tag master-data
 * @response materialsListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], materialsListHandler);

import { materialsCreateHandler } from "@/modules/master-data/materials-create/materials-create.handler";

/**
 * Material — create (Super Admin only)
 * @tag master-data
 * @body materialsCreateRequest
 * @response materialsCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], materialsCreateHandler);
