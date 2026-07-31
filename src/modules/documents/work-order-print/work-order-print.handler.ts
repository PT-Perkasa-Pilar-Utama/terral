import type { NextRequest } from "next/server";
import { workOrderPrintService } from "./work-order-print.service";
import { findPrinterUserInfo } from "../documents.repository";
import type { RouteContext } from "@/middleware/rbac";
import type { AuthUser } from "@/middleware/auth";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";
import { config } from "@/lib/config";

/**
 * Handles the print-ready SPK document generation request.
 * Returns raw text/html on success (compatible with FE res.text()).
 * Returns standard JSON error envelope on failure.
 */
export async function workOrderPrintHandler(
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

    const user = _user as AuthUser | undefined;
    let printedBy: { name: string; username: string } | undefined;
    if (user?.id) {
      printedBy = await findPrinterUserInfo(user.id);
    }

    const html = await workOrderPrintService(workOrderId, config.APP_URL, printedBy);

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
