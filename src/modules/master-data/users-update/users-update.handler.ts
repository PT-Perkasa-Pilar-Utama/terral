import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError, UnprocessableEntityError } from "@/lib/errors";
import { usersUpdateRequestSchema } from "./users-update.schema";
import { usersUpdateService } from "./users-update.service";

export async function usersUpdateHandler(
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

    const json = await req.json().catch(() => null);
    const parsed = usersUpdateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await usersUpdateService({
      id,
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result, 200);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
