import { withRbac } from "@/middleware/rbac";
import { customersUpdateHandler } from "@/modules/master-data/customers-update/customers-update.handler";

/**
 * Pelanggan — update (Super Admin only)
 * @tag master-data
 * @body customersUpdateRequest
 * @response customersUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], customersUpdateHandler);

import { customersDeleteHandler } from "@/modules/master-data/customers-delete/customers-delete.handler";

/**
 * Pelanggan — soft delete (is_active = false)
 * @tag master-data
 * @response customersDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], customersDeleteHandler);
