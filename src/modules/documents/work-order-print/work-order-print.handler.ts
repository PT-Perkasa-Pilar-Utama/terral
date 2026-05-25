import type { NextRequest } from "next/server";
import { workOrderPrintService } from "./work-order-print.service";
import type { RouteContext } from "@/middleware/rbac";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";

/**
 * Handles the print-ready SPK document generation request.
 * Returns raw text/html on success (compatible with FE res.text()).
 * Returns standard JSON error envelope on failure.
 */
export async function workOrderPrintHandler(
  req: NextRequest,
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

    const host = req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const baseUrl = `${proto}://${host}`;

    const html = await workOrderPrintService(workOrderId, baseUrl);

    return new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
      },
    });
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
