import type { NextRequest } from "next/server";
import { detailService } from "./detail.service";
import type { RouteContext } from "@/middleware/rbac";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonOk, jsonFromUnknown } from "@/lib/http";

export async function detailHandler(
  _req: NextRequest,
  _user: unknown,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const workOrderId = typeof id === "string" ? id : id?.[0];

    if (!workOrderId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Surat Perintah Kerja wajib diisi");
    }

    const result = await detailService(workOrderId);
    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
