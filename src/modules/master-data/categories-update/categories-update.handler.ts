import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError, UnprocessableEntityError } from "@/lib/errors";
import { categoriesUpdateRequestSchema } from "./categories-update.schema";
import { categoriesUpdateService } from "./categories-update.service";

export async function categoriesUpdateHandler(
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

    const json = await req.json();
    const parsed = categoriesUpdateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await categoriesUpdateService({
      id: categoryId,
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result, 200);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
