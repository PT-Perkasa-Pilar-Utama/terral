import type { NextRequest } from "next/server";
import { voucherReprintService } from "./voucher-reprint.service";
import type { RouteContext } from "@/middleware/rbac";
import type { AuthUser } from "@/middleware/auth";
import { z } from "@/lib/zod";
import { ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";

const paramsSchema = z.object({
  id: z.string().uuid("ID must be UUID"),
});

/**
 * Handler for POST /api/v1/documents/vouchers/:id/reprint.
 * Validates route parameters and calls the service.
 */
export async function voucherReprintHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const paramsParsed = paramsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      const details = paramsParsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await voucherReprintService({
      id: paramsParsed.data.id,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
