import { withRbac } from "@/middleware/rbac";
import { usersForceLogoutHandler } from "@/modules/master-data/users-force-logout/users-force-logout.handler";

/**
 * Invalidate every outstanding session for a user
 * @tag master-data
 * @response UsersForceLogoutResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["super_admin"], usersForceLogoutHandler);
