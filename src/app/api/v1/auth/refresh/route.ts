import { refreshHandler } from "@/modules/auth/refresh/refresh.handler";

/**
 * Refresh access token using terral_refresh HttpOnly cookie
 * @tag auth
 * @response RefreshResponse
 * @openapi
 */
export const POST = refreshHandler;
