import type { NextRequest } from "next/server";
import { ValidationError } from "@/lib/errors";
import { enforceRateLimit, rateLimitHeaders } from "@/lib/rate-limit";
import { applyHeaders, ipFromRequest } from "@/lib/http";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { reportTypeSchema, reportingExportQuerySchema } from "./export.schema";
import { EXPORT_RATE_LIMIT_MAX, EXPORT_RATE_LIMIT_WINDOW_SECONDS } from "./export.constants";
import { reportingExportService } from "./export.service";

/**
 * Handle GET /api/v1/reporting/{report}/export
 */
export async function reportingExportHandler(
  req: NextRequest,
  user: AuthUser,
  ctx: RouteContext,
): Promise<Response> {
  const rawParams = ctx.params ? await ctx.params : {};
  const reportParam = Array.isArray(rawParams.report) ? rawParams.report[0] : rawParams.report;

  const parsedReport = reportTypeSchema.safeParse(reportParam);
  if (!parsedReport.success) {
    throw new ValidationError("Laporan tidak valid");
  }

  const { searchParams } = new URL(req.url);

  // Repeated keys become arrays; bracket suffixes like `supplier_id[]` are normalised.
  const rawQuery: Record<string, unknown> = {};
  for (const key of searchParams.keys()) {
    const normalizedKey = key.endsWith("[]") ? key.slice(0, -2) : key;
    const all = searchParams.getAll(key);
    if (all.length > 1) {
      rawQuery[normalizedKey] = all;
    } else if (all.length === 1) {
      rawQuery[normalizedKey] = all[0];
    }
  }

  const parsedQuery = reportingExportQuerySchema.safeParse(rawQuery);
  if (!parsedQuery.success) {
    const fieldErrors = parsedQuery.error.flatten().fieldErrors;
    const details: Array<{ field: string; message: string }> = [];
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        details.push({ field, message: messages[0] ?? "" });
      }
    }
    throw new ValidationError("Data filter tidak valid", details);
  }

  const quota = await enforceRateLimit({
    key: `rate-limit:reporting-export:${user.id}`,
    maxRequests: EXPORT_RATE_LIMIT_MAX,
    windowSeconds: EXPORT_RATE_LIMIT_WINDOW_SECONDS,
    message: `Ekspor terlalu sering. Maksimal ${EXPORT_RATE_LIMIT_MAX} kali per menit.`,
  });

  const { buffer, filename, row_count } = await reportingExportService({
    ...parsedQuery.data,
    report: parsedReport.data,
    actorId: user.id,
    ipAddress: ipFromRequest(req) || null,
  });

  const response = new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Row-Count": String(row_count),
    },
  });
  // The proxy withholds its headers from this route, so the export quota is sent here.
  applyHeaders(response, rateLimitHeaders(quota));
  return response;
}
