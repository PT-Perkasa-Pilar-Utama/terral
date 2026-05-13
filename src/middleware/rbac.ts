import type { NextRequest } from "next/server";
import type { Role } from "@terral/shared";
import { authenticate } from "./auth";
import type { AuthUser } from "./auth";
import { ForbiddenError, isDomainError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";

// Handler shape every endpoint exports. `ctx` is the optional Next.js route
// context (carries dynamic `params` as `Promise<{ ... }>` in Next 15+).
export type RouteContext = { params?: Promise<Record<string, string | string[]>> };

export type AuthenticatedHandler = (
  req: NextRequest,
  user: AuthUser,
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
    try {
      const user = await authenticate(req);
      if (!allowed.has(user.role)) {
        throw new ForbiddenError();
      }
      return await handler(req, user, ctx);
    } catch (err) {
      if (isDomainError(err)) return jsonFromUnknown(err);
      return jsonFromUnknown(err);
    }
  };
}
