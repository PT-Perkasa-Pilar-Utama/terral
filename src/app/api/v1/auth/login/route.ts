import { loginHandler } from "@/modules/auth/login/login.handler";

/**
 * Login akun (AC-15.01 / AC-15.02 / AC-15.03)
 * @tag auth
 * @body LoginRequest
 * @response LoginResponse
 * @openapi
 */
export const POST = loginHandler;
