import { withRbac } from "@/middleware/rbac";
import { usersUpdateHandler } from "@/modules/master-data/users-update/users-update.handler";

/**
 * User — update
 * @tag master-data
 * @body UsersUpdateRequest
 * @response UsersUpdateResponse
 * @auth bearer
 * @openapi
 */
export const PATCH = withRbac(["super_admin"], usersUpdateHandler);

import { usersDeleteHandler } from "@/modules/master-data/users-delete/users-delete.handler";

/**
 * User — soft delete + force-logout every refresh token
 * @tag master-data
 * @response UsersDeleteResponse
 * @auth bearer
 * @openapi
 */
export const DELETE = withRbac(["super_admin"], usersDeleteHandler);
