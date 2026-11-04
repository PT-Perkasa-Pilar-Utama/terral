import type { NextRequest } from "next/server";
import type { Role } from "@terral/shared";
import { verifyAccessToken } from "@/lib/jwt";
import { UnauthorizedError, SessionRevokedError } from "@/lib/errors";
import { authRepository } from "@/modules/auth/auth.repository";
import { logger } from "@/lib/logger";
import { redis } from "@/lib/redis";
import {
  accessTokenFromCookie,
  bearerTokenFromRequest,
  refreshTokenFromCookie,
} from "./auth-token";

// Token helpers live in auth-token.ts. They are re-exported here for existing callers.
export { accessTokenFromCookie, bearerTokenFromRequest, refreshTokenFromCookie };

// AuthUser is the minimal identity attached to authenticated requests by
// `withRbac`. Handlers receive this as their second argument.
export type AuthUser = {
  id: string;
  role: Role;
  jti: string;
};

// Verify the request's access token and return the authenticated user. Throws
// `UnauthorizedError` for missing/expired/invalid tokens. Does NOT check role
// — that is `withRbac`'s job.
export async function authenticate(req: NextRequest | Request): Promise<AuthUser> {
  const token = bearerTokenFromRequest(req) ?? accessTokenFromCookie(req);
  if (token === null) {
    throw new UnauthorizedError("Token tidak ditemukan");
  }
  let claims;
  try {
    claims = await verifyAccessToken(token);
  } catch {
    throw new UnauthorizedError("Token tidak valid atau sudah kadaluarsa");
  }

  const blacklistReason = await redis.get(`auth:blacklist:${claims.jti}`).catch((err: unknown) => {
    logger.warn({ err }, "Redis session-revocation check failed. Failing open.");
    return null;
  });
  if (blacklistReason === "revoked") {
    throw new SessionRevokedError(
      "Sesi Anda telah berakhir karena akun telah login di perangkat lain",
    );
  }
  if (blacklistReason) {
    throw new UnauthorizedError("Token tidak valid atau sudah kadaluarsa");
  }
  const activeUser = await authRepository.findActiveUserById(claims.sub);
  if (!activeUser) {
    throw new UnauthorizedError("User tidak aktif atau telah dihapus");
  }
  return { id: claims.sub, role: claims.role, jti: claims.jti };
}
