import type { NextRequest } from "next/server";
import { exportService } from "./export.service";
import { auditExportRequestSchema } from "./export.schema";
import { ValidationError } from "@/lib/errors";
import { applyHeaders, ipFromRequest } from "@/lib/http";
import {
  enforceRateLimit,
  EXPORT_RATE_LIMIT_MAX,
  EXPORT_RATE_LIMIT_WINDOW_SECONDS,
  rateLimitHeaders,
} from "@/lib/rate-limit";
import type { AuthUser } from "@/middleware/auth";

/**
 * Handle POST /audit/export requests to export audit logs as XLSX.
 */
export async function exportHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  let body = {};
  try {
    body = await req.json();
  } catch {
    // Safe fallback for empty request body
  }

  const parsed = auditExportRequestSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const details: Array<{ field: string; message: string }> = [];
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        details.push({ field, message: messages[0] ?? "" });
      }
    }
    throw new ValidationError("Data tidak valid", details);
  }

  const actorId = user.id;
  const ipAddress = ipFromRequest(req) || null;

  // Rate Limiting: max 5 exports per minute per user
  const quota = await enforceRateLimit({
    key: `rate-limit:audit-export:${actorId}`,
    maxRequests: EXPORT_RATE_LIMIT_MAX,
    windowSeconds: EXPORT_RATE_LIMIT_WINDOW_SECONDS,
    message: `Ekspor terlalu sering. Maksimal ${EXPORT_RATE_LIMIT_MAX} kali per menit.`,
  });

  const { buffer, row_count } = await exportService({
    ...parsed.data,
    actorId,
    ipAddress,
  });

  const dateStr = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  const response = new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename=audit-trail-${dateStr}.xlsx`,
      "X-Row-Count": String(row_count),
    },
  });
  // The proxy withholds its headers from this route, so the export quota is sent here.
  applyHeaders(response, rateLimitHeaders(quota));
  return response;
}
