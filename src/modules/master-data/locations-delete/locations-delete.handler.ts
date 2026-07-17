import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { locationsDeleteService } from "./locations-delete.service";

export async function locationsDeleteHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const locationId = typeof id === "string" ? id : id?.[0];

    if (!locationId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Lokasi wajib diisi");
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await locationsDeleteService({
      id: locationId,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
