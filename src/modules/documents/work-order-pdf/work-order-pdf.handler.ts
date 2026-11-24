import type { NextRequest } from "next/server";
import type { RouteContext } from "@/middleware/rbac";
import { UnprocessableEntityError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";
import { config } from "@/lib/config";
import { findPrinterUserInfo } from "../documents.repository";
import { workOrderPdfService } from "./work-order-pdf.service";

function extractUserId(user: unknown): string | undefined {
  if (user !== null && typeof user === "object" && "id" in user && typeof user.id === "string") {
    return user.id;
  }
  return undefined;
}

/**
 * Handles GET /api/v1/documents/work-orders/:id/pdf.
 * Returns application/pdf on success and standard JSON error envelope on failure.
 */
export async function workOrderPdfHandler(
  _req: NextRequest,
  user: unknown,
  ctx: RouteContext,
): Promise<Response> {
  try {
    const params = await ctx.params;
    const id = params?.id;
    const workOrderId = typeof id === "string" ? id : id?.[0];

    if (!workOrderId) {
      throw new UnprocessableEntityError("MISSING_ID", "ID Surat Perintah Kerja wajib diisi");
    }

    const userId = extractUserId(user);
    const printedBy = userId ? await findPrinterUserInfo(userId) : undefined;

    const { bytes, filename } = await workOrderPdfService(workOrderId, config.APP_URL, printedBy);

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
