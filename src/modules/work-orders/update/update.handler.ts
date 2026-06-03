import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { ValidationError, InvalidTransitionError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { updateWorkOrderParamsSchema, updateWorkOrderRequestSchema } from "./update.schema";
import { updateService } from "./update.service";

/**
 * Handler for PATCH /api/v1/work-orders/:id.
 * Enforces path/body validations, checks forbidden state transitions, and resolves actor context.
 */
export async function updateHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    // 1. Parse and validate path parameters
    const paramsParsed = updateWorkOrderParamsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      const details = paramsParsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const rawBody = await req.json();

    // 2. Reject direct status transitions here per API specification
    if ("status" in rawBody) {
      throw new InvalidTransitionError("Transisi status tidak diizinkan");
    }

    // 3. Parse and validate request body
    const bodyParsed = updateWorkOrderRequestSchema.safeParse(rawBody);
    if (!bodyParsed.success) {
      const details = bodyParsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    // 4. Delegate to the update service
    const result = await updateService({
      workOrderId: paramsParsed.data.id,
      payload: bodyParsed.data,
      actorId: user.id,
      actorRole: user.role as "fieldman_1" | "fieldman_2" | "super_admin",
      ipAddress,
    });

    return jsonOk({
      id: result.id,
      updated_at: result.updatedAt.toISOString(),
    });
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
