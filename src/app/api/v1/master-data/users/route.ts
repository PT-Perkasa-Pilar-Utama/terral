import { withRbac } from "@/middleware/rbac";
import { usersListHandler } from "@/modules/master-data/users-list/users-list.handler";

/**
 * User — list
 * @tag master-data
 * @response UsersListResponse
 * @auth bearer
 * @openapi
 */
export const GET = withRbac(["super_admin"], usersListHandler);

import { usersCreateHandler } from "@/modules/master-data/users-create/users-create.handler";

/**
 * User — create
 * @tag master-data
 * @body UsersCreateRequest
 * @response UsersCreateResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], usersCreateHandler);
