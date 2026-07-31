import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { jsonOk, jsonFromUnknown } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { checkDuplicateRequestSchema } from "./check-duplicate.schema";
import { checkDuplicateService } from "./check-duplicate.service";

/**
 * Handler for POST /api/v1/work-orders/check-duplicate.
 * Parses and validates input, executes service.
 */
export async function checkDuplicateHandler(req: NextRequest, _user: AuthUser): Promise<Response> {
  try {
    const json = await req.json();
    const parsed = checkDuplicateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const result = await checkDuplicateService(parsed.data);

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
