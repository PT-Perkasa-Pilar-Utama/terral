import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError, UnprocessableEntityError } from "@/lib/errors";
import { driversUpdateRequestSchema } from "./drivers-update.schema";
import { driversUpdateService } from "./drivers-update.service";

export async function driversUpdateHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const driverId = typeof id === "string" ? id : id?.[0];

    if (!driverId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Sopir wajib diisi");
    }

    const json = await req.json();
    const parsed = driversUpdateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await driversUpdateService({
      id: driverId,
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
