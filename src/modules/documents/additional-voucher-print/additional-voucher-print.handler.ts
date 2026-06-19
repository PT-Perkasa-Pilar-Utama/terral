import type { NextRequest } from "next/server";
import { additionalVoucherPrintService } from "./additional-voucher-print.service";
import type { RouteContext } from "@/middleware/rbac";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";

/**
 * Handles the print-ready additional voucher document generation request.
 * Returns raw text/html on success.
 * Returns standard JSON error envelope on failure.
 */
export async function additionalVoucherPrintHandler(
  req: NextRequest,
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

    const host = req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const baseUrl = `${proto}://${host}`;

    const html = await additionalVoucherPrintService(voucherId, baseUrl);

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
