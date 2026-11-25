import type { NextRequest } from "next/server";
import { vehiclesListService } from "./vehicles-list.service";
import { vehiclesListQuerySchema } from "./vehicles-list.schema";
import { jsonFromUnknown, jsonError, jsonOk } from "@/lib/http";
import { extractSearchParams } from "@/lib/search-columns";

export async function vehiclesListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = vehiclesListQuerySchema.safeParse(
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

    const {
      q,
      searchColumns,
      is_active,
      page,
      limit,
      exclude_ongoing,
      vehicle_type,
      sortBy,
      sortOrder,
    } = parsed.data;

    const result = await vehiclesListService({
      q,
      searchColumns,
      isActive: is_active,
      page,
      limit,
      exclude_ongoing,
      vehicle_type,
      sortBy,
      sortOrder,
    });
    return jsonOk(result.data, 200, result.meta);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
