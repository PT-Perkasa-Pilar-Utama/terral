import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError, UnprocessableEntityError } from "@/lib/errors";
import { customersUpdateRequestSchema } from "./customers-update.schema";
import { customersUpdateService } from "./customers-update.service";

export async function customersUpdateHandler(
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

    const json = await req.json();
    const parsed = customersUpdateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await customersUpdateService({
      id: customerId,
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
