import type { NextRequest } from "next/server";
import { voucherRedeemService } from "./voucher-redeem.service";
import { renderVoucherRedemptionHtml } from "./voucher-redeem-html";
import type { RouteContext } from "@/middleware/rbac";
import { ValidationError, isDomainError } from "@/lib/errors";
import { ipFromRequest } from "@/lib/http";
import { z } from "@/lib/zod";

const voucherRedeemParamsSchema = z.object({
  id: z.string().uuid(),
});

/**
 * Public callback triggered when scanning a physical voucher's QR.
 * Serves a highly premium Bahasa Indonesia HTML page on both success and failure.
 */
export async function voucherRedeemHandler(req: NextRequest, ctx: RouteContext): Promise<Response> {
  try {
    const parsed = voucherRedeemParamsSchema.safeParse(await ctx.params);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const { searchParams } = new URL(req.url);
    const token = searchParams.get("t");
    const ipAddress = ipFromRequest(req);

    const { html } = await voucherRedeemService({
      voucherId: parsed.data.id,
      token,
      ipAddress,
    });

    return new Response(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
      },
    });
  } catch (err) {
    if (isDomainError(err)) {
      const errorHtml = renderVoucherRedemptionHtml({
        success: false,
        message: err.message,
        code: err.code,
      });

      return new Response(errorHtml, {
        status: err.status,
        headers: {
          "content-type": "text/html; charset=utf-8",
        },
      });
    }

    // Uncaught fallback
    const fallbackHtml = renderVoucherRedemptionHtml({
      success: false,
      message: "Terjadi kesalahan internal pada server.",
      code: "INTERNAL_ERROR",
    });

    return new Response(fallbackHtml, {
      status: 500,
      headers: {
        "content-type": "text/html; charset=utf-8",
      },
    });
  }
}
