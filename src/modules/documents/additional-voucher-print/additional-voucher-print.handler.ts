import type { NextRequest } from "next/server";
import { additionalVoucherPrintService } from "./additional-voucher-print.service";
import type { RouteContext } from "@/middleware/rbac";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";
import { config } from "@/lib/config";

/**
 * Handles the print-ready additional voucher document generation request.
 * Returns raw text/html on success.
 * Returns standard JSON error envelope on failure.
 */
export async function additionalVoucherPrintHandler(
  _req: NextRequest,
  _user: unknown,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const voucherId = typeof id === "string" ? id : id?.[0];

    if (!voucherId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Voucher wajib diisi");
    }

    const html = await additionalVoucherPrintService(voucherId, config.APP_URL);

    return new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        pragma: "no-cache",
        expires: "0",
      },
    });
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
