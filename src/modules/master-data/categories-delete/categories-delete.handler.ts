import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { UnprocessableEntityError } from "@/lib/errors";
import { categoriesDeleteService } from "./categories-delete.service";

export async function categoriesDeleteHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const categoryId = typeof id === "string" ? id : id?.[0];

    if (!categoryId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Kategori wajib diisi");
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await categoriesDeleteService({
      id: categoryId,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result, 200);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
