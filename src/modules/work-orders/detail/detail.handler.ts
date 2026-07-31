import type { NextRequest } from "next/server";
import { detailService } from "./detail.service";
import type { RouteContext } from "@/middleware/rbac";
import { ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { workOrderDetailParamsSchema } from "./detail.schema";

export async function detailHandler(
  _req: NextRequest,
  _user: unknown,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const parsed = workOrderDetailParamsSchema.safeParse(await ctx.params);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const result = await detailService(parsed.data.id);
    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
