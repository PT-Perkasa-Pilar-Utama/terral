import { withRbac } from "@/middleware/rbac";
import { suppliersListHandler } from "@/modules/master-data/suppliers-list/suppliers-list.handler";

/**
 * Pemasok — autocomplete + list
 * @tag master-data
 * @response suppliersListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], suppliersListHandler);

import { suppliersCreateHandler } from "@/modules/master-data/suppliers-create/suppliers-create.handler";

/**
 * Pemasok — create (Super Admin only)
 * @tag master-data
 * @body suppliersCreateRequest
 * @response suppliersCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], suppliersCreateHandler);
