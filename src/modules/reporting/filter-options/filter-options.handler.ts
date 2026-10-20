import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ValidationError } from "@/lib/errors";
import type { RouteContext } from "@/middleware/rbac";
import { REPORT_TYPES } from "@/modules/reporting/reporting.schema";
import type { ReportType } from "@/modules/reporting/reporting.schema";
import { filterOptionsQuerySchema } from "./filter-options.schema";
import { filterOptionsService } from "./filter-options.service";

function isReportType(value: string): value is ReportType {
  return (REPORT_TYPES as readonly string[]).includes(value);
}

/**
 * Handle GET /api/v1/reporting/{report}/filter-options
 */
export async function filterOptionsHandler(
  req: NextRequest,
  _user: unknown,
  ctx: RouteContext,
): Promise<Response> {
  const rawParams = ctx.params ? await ctx.params : {};
  const reportParam = Array.isArray(rawParams.report) ? rawParams.report[0] : rawParams.report;

  if (!reportParam || !isReportType(reportParam)) {
    throw new ValidationError("Parameter laporan wajib diisi");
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

  const parsed = filterOptionsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const details: Array<{ field: string; message: string }> = [];
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        details.push({ field, message: messages[0] ?? "" });
      }
    }
    throw new ValidationError("Parameter filter options tidak valid", details);
  }

  const result = await filterOptionsService(reportParam, parsed.data);
  return NextResponse.json(result, { status: 200 });
}
