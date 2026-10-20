import type { NextRequest } from "next/server";
import { RateLimitedError, ValidationError } from "@/lib/errors";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";
import type { AuthUser } from "@/middleware/auth";
import type { RouteContext } from "@/middleware/rbac";
import { reportTypeSchema, reportingExportQuerySchema } from "./export.schema";
import { reportingExportService } from "./export.service";
import { validateDateWindow } from "../reporting-date";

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

  // Extract query parameters, supporting multi-values and bracket suffixes like `supplier_id[]`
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

  // Report-specific validation rules
  if (parsedQuery.data.quantity_type && parsedReport.data !== "sale-haulage") {
    throw new ValidationError("Jenis kuantitas hanya berlaku untuk laporan penjualan jasa angkut");
  }

  // Validate 62-day date window
  validateDateWindow(parsedQuery.data.date_from, parsedQuery.data.date_to);

  const actorId = user.id;
  const ipAddress = req.headers.get("x-forwarded-for") ?? null;

  // Rate Limiting: max 5 exports per minute per user (reusing Audit pattern)
  try {
    const redisKey = `rate-limit:reporting-export:${actorId}`;
    const count = await redis.incr(redisKey);
    if (count === 1) {
      await redis.expire(redisKey, 60);
    }
    if (count > 5) {
      throw new RateLimitedError("Ekspor terlalu sering. Maksimal 5 kali per menit.");
    }
  } catch (redisErr) {
    if (redisErr instanceof RateLimitedError) {
      throw redisErr;
    }
    logger.warn({ err: redisErr }, "Redis rate limiting failed. Bypassing.");
  }

  const { buffer, filename, row_count } = await reportingExportService({
    ...parsedQuery.data,
    report: parsedReport.data,
    actorId,
    ipAddress,
  });

  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Row-Count": String(row_count),
    },
  });
}
