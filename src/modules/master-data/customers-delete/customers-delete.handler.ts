import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { customersDeleteService } from "./customers-delete.service";

export async function customersDeleteHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const customerId = typeof id === "string" ? id : id?.[0];

    if (!customerId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Pelanggan wajib diisi");
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await customersDeleteService({
      id: customerId,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
