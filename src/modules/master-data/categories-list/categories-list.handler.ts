import type { NextRequest } from "next/server";
import { categoriesListService } from "./categories-list.service";
import { categoriesListQuerySchema } from "./categories-list.schema";
import { jsonFromUnknown, jsonError, jsonOk } from "@/lib/http";

export async function categoriesListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = categoriesListQuerySchema.safeParse(Object.fromEntries(searchParams));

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

    const { type, q } = parsed.data;

    const result = await categoriesListService({
      type,
      q,
    });
    return jsonOk(result, 200);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
