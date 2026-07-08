import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError, UnprocessableEntityError } from "@/lib/errors";
import { travelAllowanceRatesUpdateRequestSchema } from "./travel-allowance-rates-update.schema";
import { travelAllowanceRatesUpdateService } from "./travel-allowance-rates-update.service";

export async function travelAllowanceRatesUpdateHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const rateId = typeof id === "string" ? id : id?.[0];

    if (!rateId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Tarif Uang Jalan wajib diisi");
    }

    const json = await req.json();
    const parsed = travelAllowanceRatesUpdateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await travelAllowanceRatesUpdateService({
      id: rateId,
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
