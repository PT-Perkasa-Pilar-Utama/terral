import type { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { RateLimitedError } from "@/lib/errors";
import { ipFromRequest, jsonFromDomainError } from "@/lib/http";
import { logger } from "@/lib/logger";
import { verifyAccessToken, verifyRefreshToken } from "@/lib/jwt";
import { enforceRateLimit, rateLimitHeaders, UNKNOWN_CLIENT_IP } from "@/lib/rate-limit";
import {
  accessTokenFromCookie,
  bearerTokenFromRequest,
  refreshTokenFromCookie,
} from "@/middleware/auth-token";

// Global per-client limit for every /api/v1 route, applied from src/proxy.ts.
// Auth and RBAC stay in withRbac: this module only counts requests.

const API_RATE_LIMIT_WINDOW_SECONDS = 60;

const API_PATH_PREFIX = "/api/v1/";
const HEALTH_PATH = "/api/v1/health";
const MASTER_DATA_PATH_PREFIX = "/api/v1/master-data/";
const READ_METHOD = "GET";
const API_RATE_LIMIT_KEY_PREFIX = "rate-limit:api:";
const AUTOCOMPLETE_RATE_LIMIT_KEY_PREFIX = "rate-limit:api:autocomplete:";
const API_RATE_LIMIT_MESSAGE = "Terlalu banyak permintaan. Coba lagi nanti.";

// Routes that run their own limiter and set their own quota headers. The global
// limiter still counts them, but withholds its headers: Next keeps the proxy's
// same-named headers and drops the route's (see src/proxy.ts).
const ROUTE_LIMITED_API_PATHS: ReadonlySet<string> = new Set([
  "/api/v1/auth/login",
  "/api/v1/audit/export",
]);
// `/api/v1/reporting/[report]/export` has a dynamic segment, so it is matched by pattern.
const REPORTING_EXPORT_PATH_PATTERN = /^\/api\/v1\/reporting\/[^/]+\/export$/;

function hasRouteLimiter(path: string): boolean {
  return ROUTE_LIMITED_API_PATHS.has(path) || REPORTING_EXPORT_PATH_PATTERN.test(path);
}

export type ApiRateLimitOutcome = {
  blocked: NextResponse | null;
  headers: Record<string, string>;
};

type ApiRateLimitBucket = {
  keyPrefix: string;
  maxRequests: number;
};

// Master-data reads are the autocomplete and list path, with their own budget
// (docs/technical-specs/07-security.md §7.5). Every other request uses the default.
function bucketFor(method: string, path: string): ApiRateLimitBucket {
  if (method === READ_METHOD && path.startsWith(MASTER_DATA_PATH_PREFIX)) {
    return {
      keyPrefix: AUTOCOMPLETE_RATE_LIMIT_KEY_PREFIX,
      maxRequests: config.RATE_LIMIT_AUTOCOMPLETE_RPM,
    };
  }
  return { keyPrefix: API_RATE_LIMIT_KEY_PREFIX, maxRequests: config.RATE_LIMIT_DEFAULT_RPM };
}

// Only /api/v1 is limited. Static assets never live under that prefix, so they
// pass through. Health checks are exempt, matched on whole path segments so that
// /api/v1/healthz is still limited.
export function isRateLimitedApiPath(path: string): boolean {
  if (!path.startsWith(API_PATH_PREFIX)) return false;
  const isHealthCheck = path === HEALTH_PATH || path.startsWith(`${HEALTH_PATH}/`);
  return !isHealthCheck;
}

// Picks the bucket for a request. A token counts only once it verifies: an
// unverified `sub` is attacker-chosen, and rotating fake subjects would give every
// request a fresh bucket. Anything that fails verification is keyed by client IP.
export async function rateLimitIdentity(req: NextRequest | Request): Promise<string> {
  const userId = await verifiedUserId(req);
  if (userId !== null) return `user:${userId}`;
  return `ip:${ipFromRequest(req) || UNKNOWN_CLIENT_IP}`;
}

async function verifiedUserId(req: NextRequest | Request): Promise<string | null> {
  const accessToken = bearerTokenFromRequest(req) ?? accessTokenFromCookie(req);
  if (accessToken !== null) {
    try {
      const claims = await verifyAccessToken(accessToken);
      return claims.sub;
    } catch (err) {
      // Expired and forged tokens are ordinary traffic, so this stays at debug level.
      logger.debug({ err }, "Access token did not verify. Checking refresh token if present.");
    }
  }

  // When access token is missing or expired (notably POST /api/v1/auth/refresh),
  // try identifying by the verified refresh token so refreshing sessions count
  // toward the user's quota rather than exhausting the shared client IP bucket.
  const refreshToken = refreshTokenFromCookie(req);
  if (refreshToken !== null) {
    try {
      const claims = await verifyRefreshToken(refreshToken);
      return claims.sub;
    } catch (err) {
      logger.debug({ err }, "Refresh token did not verify. Keying rate limit by client IP.");
    }
  }

  return null;
}

// Counts the request against its bucket. An over-limit request gets the 429
// response; an allowed one gets the quota headers for the proxy to attach. Any
// unexpected failure fails open, so the limiter never breaks a request.
export async function applyApiRateLimit(req: NextRequest): Promise<ApiRateLimitOutcome> {
  const path = req.nextUrl.pathname;
  try {
    const identity = await rateLimitIdentity(req);
    const bucket = bucketFor(req.method, path);
    const quota = await enforceRateLimit({
      key: `${bucket.keyPrefix}${identity}`,
      maxRequests: bucket.maxRequests,
      windowSeconds: API_RATE_LIMIT_WINDOW_SECONDS,
      message: API_RATE_LIMIT_MESSAGE,
    });
    const headers = hasRouteLimiter(path) ? {} : rateLimitHeaders(quota);
    return { blocked: null, headers };
  } catch (err) {
    if (err instanceof RateLimitedError) {
      return { blocked: jsonFromDomainError(err), headers: {} };
    }
    logger.warn({ err }, "API rate limiting failed. Bypassing.");
    return { blocked: null, headers: {} };
  }
}
