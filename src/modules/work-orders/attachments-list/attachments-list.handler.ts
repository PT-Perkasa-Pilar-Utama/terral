import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { ValidationError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { attachmentsListService } from "./attachments-list.service";
import { attachmentsListParamsSchema } from "./attachments-list.schema";

export async function attachmentsListHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const paramsParsed = attachmentsListParamsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      throw new ValidationError("Data tidak valid");
    }
    const { id: workOrderId } = paramsParsed.data;

    const data = await attachmentsListService({ workOrderId });
    return jsonOk(data);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
