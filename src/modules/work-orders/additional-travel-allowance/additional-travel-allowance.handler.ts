import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { z } from "@/lib/zod";
import { ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { additionalAllowanceRequestSchema } from "./additional-travel-allowance.schema";
import { additionalTravelAllowanceService } from "./additional-travel-allowance.service";

const paramsSchema = z.object({
  id: z.string().uuid("ID must be UUID"),
});

/**
 * Handler for POST /api/v1/work-orders/:id/additional-travel-allowance.
 * Validates route parameters, request body, and calls the service.
 */
export async function additionalTravelAllowanceHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    // 1. Parse and validate path parameters
    const paramsParsed = paramsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      const details = paramsParsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const rawBody = await req.json().catch(() => null);

    // 2. Parse and validate request body
    const bodyParsed = additionalAllowanceRequestSchema.safeParse(rawBody);
    if (!bodyParsed.success) {
      const details = bodyParsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    // 3. Delegate to service
    const result = await additionalTravelAllowanceService({
      workOrderId: paramsParsed.data.id,
      amount: bodyParsed.data.amount,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result, 201);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
