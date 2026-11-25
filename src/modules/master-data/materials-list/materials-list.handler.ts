import type { NextRequest } from "next/server";
import { materialsListService } from "./materials-list.service";
import { materialsListQuerySchema } from "./materials-list.schema";
import { jsonFromUnknown, jsonError, jsonOk } from "@/lib/http";
import { extractSearchParams } from "@/lib/search-columns";

export async function materialsListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = materialsListQuerySchema.safeParse(
      extractSearchParams(searchParams, ["searchColumns"]),
    );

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

    const { q, searchColumns, is_active, page, limit, sortBy, sortOrder } = parsed.data;

    const result = await materialsListService({
      q,
      searchColumns,
      isActive: is_active,
      page,
      limit,
      sortBy,
      sortOrder,
    });
    return jsonOk(result.data, 200, result.meta);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
