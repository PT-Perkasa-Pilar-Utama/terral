import { withRbac } from "@/middleware/rbac";
import { logoutHandler } from "@/modules/auth/logout/logout.handler";

/**
 * Logout (AC-16.01). Blacklists refresh-token jti in Redis.
 * @tag auth
 * @response LogoutResponse
 * @auth bearer
 * @openapi
 */
export const POST = withRbac(["fieldman_1", "fieldman_2", "super_admin", "cashier"], logoutHandler);
