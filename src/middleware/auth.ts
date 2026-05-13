import type { NextRequest } from "next/server";
import type { Role } from "@terral/shared";
import { verifyAccessToken } from "@/lib/jwt";
import { UnauthorizedError } from "@/lib/errors";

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

// Verify the request's bearer token and return the authenticated user. Throws
// `UnauthorizedError` for missing/expired/invalid tokens. Does NOT check role
// — that is `withRbac`'s job.
export async function authenticate(req: NextRequest | Request): Promise<AuthUser> {
  const token = bearerTokenFromRequest(req);
  if (token === null) {
    throw new UnauthorizedError("Token tidak ditemukan");
  }
  try {
    const claims = await verifyAccessToken(token);
    return { id: claims.sub, role: claims.role, jti: claims.jti };
  } catch {
    throw new UnauthorizedError("Token tidak valid atau sudah kadaluarsa");
  }
}
