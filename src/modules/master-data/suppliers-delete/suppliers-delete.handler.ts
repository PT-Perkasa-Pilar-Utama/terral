import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { suppliersDeleteService } from "./suppliers-delete.service";

export async function suppliersDeleteHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const supplierId = typeof id === "string" ? id : id?.[0];

    if (!supplierId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Pemasok wajib diisi");
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await suppliersDeleteService({
      id: supplierId,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
