import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { DomainError, ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { updateWorkOrderParamsSchema, updateWorkOrderRequestSchema } from "./update.schema";
import { updateService } from "./update.service";

/**
 * Handler for PATCH /api/v1/work-orders/:id.
 * Validates path params, rejects direct status mutations, and delegates to the service.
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

    // 2. Reject direct status mutation — spec §PATCH /work-orders/:id requires 422
    if ("status" in (rawBody as Record<string, unknown>)) {
      throw new DomainError(
        "INVALID_TRANSITION",
        "Status tidak dapat diubah melalui endpoint ini",
        422,
      );
    }

    // 3. Parse and validate request body
    const bodyParsed = updateWorkOrderRequestSchema.safeParse(rawBody);
    if (!bodyParsed.success) {
      const details = bodyParsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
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
