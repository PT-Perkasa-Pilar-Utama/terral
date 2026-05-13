import { withRbac } from "@/middleware/rbac";
import { customersListHandler } from "@/modules/master-data/customers-list/customers-list.handler";

/**
 * Pelanggan — autocomplete + list
 * @tag master-data
 * @response customersListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["fieldman_1", "fieldman_2", "super_admin"], customersListHandler);

import { customersCreateHandler } from "@/modules/master-data/customers-create/customers-create.handler";

/**
 * Pelanggan — create (Super Admin only)
 * @tag master-data
 * @body customersCreateRequest
 * @response customersCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], customersCreateHandler);
