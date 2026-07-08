import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { travelAllowanceRatesDeleteService } from "./travel-allowance-rates-delete.service";

export async function travelAllowanceRatesDeleteHandler(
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

    const ipAddress = ipFromRequest(req) || null;

    const result = await travelAllowanceRatesDeleteService({
      id: rateId,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
