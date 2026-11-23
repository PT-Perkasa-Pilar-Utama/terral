import type { NextRequest } from "next/server";
import { driversListService } from "./drivers-list.service";
import { driversListQuerySchema } from "./drivers-list.schema";
import { jsonFromUnknown, jsonError, jsonOk } from "@/lib/http";

export async function driversListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = driversListQuerySchema.safeParse(Object.fromEntries(searchParams));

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

    const { q, is_active, page, limit, exclude_ongoing, sortBy, sortOrder } = parsed.data;

    const result = await driversListService({
      q,
      isActive: is_active,
      page,
      limit,
      exclude_ongoing,
      sortBy,
      sortOrder,
    });
    return jsonOk(result.data, 200, result.meta);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
