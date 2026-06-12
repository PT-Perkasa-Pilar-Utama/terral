import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { submitWorkOrderParamsSchema } from "./submit.schema";
import { submitService } from "./submit.service";

/**
 * Handler for POST /api/v1/work-orders/:id/submit.
 * Validates dynamic uuid parameter, extracts actor & IP, and executes service.
 */
export async function submitHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const parsed = submitWorkOrderParamsSchema.safeParse(params);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await submitService({
      workOrderId: parsed.data.id,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
