import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { usersForceLogoutService } from "./users-force-logout.service";

export async function usersForceLogoutHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    if (typeof id !== "string" || !id) {
      throw new UnprocessableEntityError("MISSING_ID", "ID user tidak disertakan");
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await usersForceLogoutService({
      id,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result, 200);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
