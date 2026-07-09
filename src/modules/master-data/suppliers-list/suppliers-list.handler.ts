import type { NextRequest } from "next/server";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { suppliersListQuerySchema } from "./suppliers-list.schema";
import { suppliersListService } from "./suppliers-list.service";

export async function suppliersListHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const query = Object.fromEntries(searchParams.entries());
    const parsed = suppliersListQuerySchema.safeParse(query);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Parameter kueri tidak valid", details);
    }

    const result = await suppliersListService(parsed.data);

    return jsonOk(result.data, 200, result.meta);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
