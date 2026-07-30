import type { NextRequest } from "next/server";
import type { Role } from "@terral/shared";
import { authenticate } from "./auth";
import type { AuthUser } from "./auth";
import { ForbiddenError, isDomainError } from "@/lib/errors";
import { jsonFromDomainError, jsonFromUnknown } from "@/lib/http";
import { requestLogger } from "@/lib/logger";
import { config } from "@/lib/config";
import { constantTimeEqual } from "@/lib/qr";

// Handler shape every endpoint exports. `ctx` is the optional Next.js route
// context (carries dynamic `params` as `Promise<{ ... }>` in Next 15+).
export type RouteContext = { params?: Promise<Record<string, string | string[]>> };

export type AuthenticatedHandler = (
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
) => Promise<Response> | Response;

export type UnauthenticatedHandler = (
  req: NextRequest,
  ctx: RouteContext,
) => Promise<Response> | Response;

// Wrap an authenticated handler with role-based access control. Verifies the
// bearer token, checks the role list, attaches the user, and lets the inner
// handler produce the response. Domain errors are mapped to the API envelope;
// unknown errors become 500 without leaking the stack.
//
// Usage in <service>.route.ts:
//   export const POST = withRbac(["fieldman_1"], createWorkOrderHandler);
export function withRbac(
  allowedRoles: ReadonlyArray<Role>,
  handler: AuthenticatedHandler,
): (req: NextRequest, ctx: RouteContext) => Promise<Response> {
  const allowed = new Set<Role>(allowedRoles);
  return async (req, ctx) => {
    const requestId = req.headers.get("x-request-id") ?? "";
    const reqLog = requestLogger(requestId);
    const start = performance.now();

    try {
      const user = await authenticate(req);
      if (!allowed.has(user.role)) {
        throw new ForbiddenError();
      }

      const url = new URL(req.url).pathname;
      reqLog.info({ method: req.method, url, userId: user.id, role: user.role }, "request started");

      const response = await handler(req, user, ctx);
      const durationMs = Math.round(performance.now() - start);

      reqLog.info({ statusCode: response.status, durationMs }, "request completed");

      return response;
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      if (isDomainError(err)) {
        reqLog.warn({ err, statusCode: err.status, durationMs }, "domain error");
        return jsonFromDomainError(err);
      }
      reqLog.error({ err, durationMs }, "unhandled error");
      return jsonFromUnknown(err);
    }
  };
}

/**
 * Wrap health endpoints with RBAC + Access Key authentication.
 * If X-Health-Access-Key or `access_key` query param matches HEALTH_ACCESS_KEY, access is granted.
 * Otherwise, falls back to standard JWT auth where only `super_admin` is allowed.
 */
export function withHealthAuth(
  handler: UnauthenticatedHandler,
): (req: NextRequest, ctx: RouteContext) => Promise<Response> {
  return async (req, ctx) => {
    const requestId = req.headers.get("x-request-id") ?? "";
    const reqLog = requestLogger(requestId);
    const start = performance.now();

    try {
      const urlObj = new URL(req.url);
      const accessKeyHeader = req.headers.get("x-health-access-key");
      const accessKeyQuery = urlObj.searchParams.get("access_key");
      const providedAccessKey = accessKeyHeader ?? accessKeyQuery;

      let isAccessKeyValid = false;
      if (providedAccessKey && config.HEALTH_ACCESS_KEY) {
        isAccessKeyValid = constantTimeEqual(providedAccessKey, config.HEALTH_ACCESS_KEY);
      }

      if (!isAccessKeyValid) {
        const user = await authenticate(req);
        if (user.role !== "super_admin") {
          throw new ForbiddenError();
        }
      }

      const url = urlObj.pathname;
      reqLog.info({ method: req.method, url }, "health request started");

      const response = await handler(req, ctx);
      const durationMs = Math.round(performance.now() - start);

      reqLog.info({ statusCode: response.status, durationMs }, "health request completed");

      return response;
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      if (isDomainError(err)) {
        reqLog.warn({ err, statusCode: err.status, durationMs }, "domain error");
        return jsonFromDomainError(err);
      }
      reqLog.error({ err, durationMs }, "unhandled error");
      return jsonFromUnknown(err);
    }
  };
}

/**
 * Wrap endpoints with strict Access Key authentication (e.g. /api/v1/docs).
 * Checks X-Health-Access-Key or X-Access-Key header or `access_key` query parameter against HEALTH_ACCESS_KEY.
 * Rejects with 403 Forbidden if missing/invalid.
 */
export function withAccessKeyAuth(
  handler: UnauthenticatedHandler,
): (req: NextRequest, ctx: RouteContext) => Promise<Response> {
  return async (req, ctx) => {
    const requestId = req.headers.get("x-request-id") ?? "";
    const reqLog = requestLogger(requestId);
    const start = performance.now();

    try {
      const urlObj = new URL(req.url);
      const accessKeyHeader =
        req.headers.get("x-health-access-key") ?? req.headers.get("x-access-key");
      const accessKeyQuery = urlObj.searchParams.get("access_key");
      const providedAccessKey = accessKeyHeader ?? accessKeyQuery;

      let isAccessKeyValid = false;
      if (providedAccessKey && config.HEALTH_ACCESS_KEY) {
        isAccessKeyValid = constantTimeEqual(providedAccessKey, config.HEALTH_ACCESS_KEY);
      }

      if (!isAccessKeyValid) {
        throw new ForbiddenError("Access key tidak valid atau tidak ditemukan");
      }

      const url = urlObj.pathname;
      reqLog.info({ method: req.method, url }, "access-key request started");

      const response = await handler(req, ctx);
      const durationMs = Math.round(performance.now() - start);

      reqLog.info({ statusCode: response.status, durationMs }, "access-key request completed");

      return response;
    } catch (err) {
      const durationMs = Math.round(performance.now() - start);
      if (isDomainError(err)) {
        reqLog.warn({ err, statusCode: err.status, durationMs }, "domain error");
        return jsonFromDomainError(err);
      }
      reqLog.error({ err, durationMs }, "unhandled error");
      return jsonFromUnknown(err);
    }
  };
}
