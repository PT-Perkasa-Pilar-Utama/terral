import type { NextRequest } from "next/server";
import { voucherRedeemService } from "./voucher-redeem.service";
import type { RouteContext } from "@/middleware/rbac";
import type { AuthUser } from "@/middleware/auth";
import { ValidationError } from "@/lib/errors";
import { ipFromRequest, jsonOk, jsonError, jsonFromUnknown } from "@/lib/http";
import { z } from "@/lib/zod";

const paramsSchema = z.object({
  id: z.string().uuid("ID must be UUID"),
});

export async function voucherRedeemHandler(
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

    const { searchParams } = new URL(req.url);
    const t = searchParams.get("t");
    if (!t) {
      return jsonError("VALIDATION_ERROR", "Token tidak boleh kosong", 400);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await voucherRedeemService({
      voucherId: paramsParsed.data.id,
      token: t,
      ipAddress,
      actorId: user.id,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
