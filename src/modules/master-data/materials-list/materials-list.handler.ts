import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { materialsListService } from "./materials-list.service";
import { materialsListQuerySchema } from "./materials-list.schema";
import { jsonFromUnknown, jsonError } from "@/lib/http";

export async function materialsListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = materialsListQuerySchema.safeParse(Object.fromEntries(searchParams));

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

    const { q, is_active, page, limit } = parsed.data;

    const result = await materialsListService({
      q,
      isActive: is_active,
      page,
      limit,
    });
    return NextResponse.json(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
