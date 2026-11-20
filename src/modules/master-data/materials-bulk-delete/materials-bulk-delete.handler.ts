import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { materialsBulkDeleteRequestSchema } from "./materials-bulk-delete.schema";
import { materialsBulkDeleteService } from "./materials-bulk-delete.service";

export async function materialsBulkDeleteHandler(
  req: NextRequest,
  user: AuthUser,
): Promise<Response> {
  try {
    const json = await req.json().catch(() => null);
    const parsed = materialsBulkDeleteRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await materialsBulkDeleteService({
      ids: parsed.data.ids,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
