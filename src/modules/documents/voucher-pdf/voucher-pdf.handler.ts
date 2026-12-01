import type { NextRequest } from "next/server";
import type { RouteContext } from "@/middleware/rbac";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";
import { config } from "@/lib/config";
import { voucherPdfService } from "./voucher-pdf.service";

/**
 * Handles GET /api/v1/documents/vouchers/:id/pdf.
 * Returns application/pdf on success and standard JSON error envelope on failure.
 */
export async function voucherPdfHandler(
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

    const { bytes, filename } = await voucherPdfService(voucherId, config.APP_URL);

    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${filename}"`,
        "cache-control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        pragma: "no-cache",
        expires: "0",
      },
    });
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
