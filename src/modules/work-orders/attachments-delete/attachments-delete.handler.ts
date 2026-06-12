import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { ValidationError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";
import { attachmentsDeleteService } from "./attachments-delete.service";
import { attachmentsDeleteParamsSchema } from "./attachments-delete.schema";

export async function attachmentsDeleteHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const paramsParsed = attachmentsDeleteParamsSchema.safeParse(await ctx.params);
    if (!paramsParsed.success) {
      throw new ValidationError("Data tidak valid");
    }
    const { id: workOrderId, attachmentId } = paramsParsed.data;

    await attachmentsDeleteService({
      workOrderId,
      attachmentId,
    });

    return new Response(null, { status: 204 });
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
