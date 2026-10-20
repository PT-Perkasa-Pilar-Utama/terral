import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ValidationError } from "@/lib/errors";
import { saleHaulageQuerySchema } from "./sale-haulage.schema";
import { saleHaulageService } from "./sale-haulage.service";

/**
 * Handle GET /api/v1/reporting/sale-haulage
 */
export async function saleHaulageHandler(req: NextRequest): Promise<Response> {
  const { searchParams } = new URL(req.url);

  // Extract query parameters, supporting multi-values
  const rawQuery: Record<string, unknown> = {};
  for (const key of searchParams.keys()) {
    const all = searchParams.getAll(key);
    if (all.length > 1) {
      rawQuery[key] = all;
    } else if (all.length === 1) {
      rawQuery[key] = all[0];
    }
  }

  const parsed = saleHaulageQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const details: Array<{ field: string; message: string }> = [];
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        details.push({ field, message: messages[0] ?? "" });
      }
    }

    if (fieldErrors.sort) {
      throw new ValidationError("Kolom pengurutan tidak valid", details);
    }
    throw new ValidationError("Data filter tidak valid", details);
  }

  const result = await saleHaulageService(parsed.data);
  return NextResponse.json(result, { status: 200 });
}
