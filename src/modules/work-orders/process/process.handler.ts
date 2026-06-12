import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { z } from "@/lib/zod";
import { processWorkOrderRequestSchema } from "./process.schema";
import { processService } from "./process.service";

const pathParamsSchema = z.object({
  id: z.string().uuid(),
});

/**
 * Handler for PATCH /api/v1/work-orders/:id/process.
 * Validates uuid parameter and request payload, then calls service.
 */
export async function processHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const parsedParams = pathParamsSchema.safeParse(params);

    if (!parsedParams.success) {
      const details = parsedParams.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const rawBody = await req.json();
    const parsedBody = processWorkOrderRequestSchema.safeParse(rawBody);

    if (!parsedBody.success) {
      const details = parsedBody.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await processService({
      workOrderId: parsedParams.data.id,
      actorId: user.id,
      ipAddress,
      volume: parsedBody.data.volume,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
