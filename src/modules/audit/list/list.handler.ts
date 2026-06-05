import type { NextRequest } from "next/server";
import { listService } from "./list.service";
import { auditListQuerySchema } from "./list.schema";
import { jsonFromUnknown, jsonError, jsonOk } from "@/lib/http";

/**
 * Handle GET /audit requests to list and filter audit log entries.
 */
export async function listHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const queryObj = Object.fromEntries(searchParams.entries());
    const parsed = auditListQuerySchema.safeParse(queryObj);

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

    const result = await listService(parsed.data);
    return jsonOk(result.data, 200, result.meta);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
