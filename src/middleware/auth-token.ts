import type { NextRequest } from "next/server";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@terral/shared";

// Token extraction from a request. Kept apart from auth.ts so that src/proxy.ts can
// read auth tokens without loading the auth repository and the DB client.

// Extract the bearer token from the Authorization header. Returns null when
// the header is missing or malformed — callers translate this to a 401.
export function bearerTokenFromRequest(req: NextRequest | Request): string | null {
  const header = req.headers.get("authorization");
  if (!header) return null;
  const match = /^Bearer (.+)$/i.exec(header);
  if (!match) return null;
  return match[1] ?? null;
}

function cookieValue(req: NextRequest | Request, cookieName: string): string | null {
  if ("cookies" in req) {
    return req.cookies.get(cookieName)?.value ?? null;
  }

  const cookieHeader = req.headers.get("cookie");
  if (cookieHeader === null) return null;

  const cookies = cookieHeader.split(";").map((cookie) => cookie.trim());
  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");
    if (separatorIndex === -1) continue;
    const name = cookie.slice(0, separatorIndex);
    if (name !== cookieName) continue;
    return cookie.slice(separatorIndex + 1) || null;
  }

  return null;
}

export function accessTokenFromCookie(req: NextRequest | Request): string | null {
  return cookieValue(req, ACCESS_COOKIE_NAME);
}

export function refreshTokenFromCookie(req: NextRequest | Request): string | null {
  return cookieValue(req, REFRESH_COOKIE_NAME);
}
