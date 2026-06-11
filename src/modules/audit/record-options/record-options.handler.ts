import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { recordOptionsService } from "./record-options.service";
import { auditRecordOptionsQuerySchema } from "./record-options.schema";
import { jsonError } from "@/lib/http";

/**
 * Handle GET /audit/record-options requests to get distinct work orders with audit log entries.
 */
export async function recordOptionsHandler(req: NextRequest): Promise<Response> {
  const { searchParams } = new URL(req.url);
  const queryObj = Object.fromEntries(searchParams.entries());
  const parsed = auditRecordOptionsQuerySchema.safeParse(queryObj);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const details: Array<{ field: string; message: string }> = [];
    for (const [field, messages] of Object.entries(fieldErrors)) {
      if (messages && messages.length > 0) {
        details.push({ field, message: messages[0] ?? "" });
      }
    }
    return jsonError("VALIDATION_ERROR", "Data tidak valid", 400, details);
  }

  const result = await recordOptionsService(parsed.data);
  return NextResponse.json(
    {
      success: true,
      data: result.data,
      meta: result.meta,
    },
    { status: 200 },
  );
}
