import type { NextRequest } from "next/server";
import { ACCESS_COOKIE_NAME } from "@terral/shared";
import type { Role } from "@terral/shared";
import { verifyAccessToken } from "@/lib/jwt";
import { UnauthorizedError, SessionRevokedError } from "@/lib/errors";
import { authRepository } from "@/modules/auth/auth.repository";
import { redis } from "@/lib/redis";

// AuthUser is the minimal identity attached to authenticated requests by
// `withRbac`. Handlers receive this as their second argument.
export type AuthUser = {
  id: string;
  role: Role;
  jti: string;
};

// Extract the bearer token from the Authorization header. Returns null when
// the header is missing or malformed — callers translate this to a 401.
export function bearerTokenFromRequest(req: NextRequest | Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer (.+)$/i.exec(header);
  if (!match) return null;
  return match[1] ?? null;
}

export function accessTokenFromCookie(req: NextRequest | Request): string | null {
  if ("cookies" in req) {
    return req.cookies.get(ACCESS_COOKIE_NAME)?.value ?? null;
  }

  const cookieHeader = req.headers.get("cookie");
  if (cookieHeader === null) return null;

  const cookies = cookieHeader.split(";").map((cookie) => cookie.trim());
  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");
    if (separatorIndex === -1) continue;
    const name = cookie.slice(0, separatorIndex);
    if (name !== ACCESS_COOKIE_NAME) continue;
    return cookie.slice(separatorIndex + 1) || null;
  }

  return null;
}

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

  const blacklistReason = await redis.get(`auth:blacklist:${claims.jti}`);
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
