import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { vehiclesDeleteService } from "./vehicles-delete.service";

export async function vehiclesDeleteHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const vehicleId = typeof id === "string" ? id : id?.[0];

    if (!vehicleId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Kendaraan wajib diisi");
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await vehiclesDeleteService({
      id: vehicleId,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
