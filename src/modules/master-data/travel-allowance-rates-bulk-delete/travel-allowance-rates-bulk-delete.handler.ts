import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { travelAllowanceRatesBulkDeleteRequestSchema } from "./travel-allowance-rates-bulk-delete.schema";
import { travelAllowanceRatesBulkDeleteService } from "./travel-allowance-rates-bulk-delete.service";

export async function travelAllowanceRatesBulkDeleteHandler(
  req: NextRequest,
  user: AuthUser,
): Promise<Response> {
  try {
    const json = await req.json().catch(() => null);
    const parsed = travelAllowanceRatesBulkDeleteRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await travelAllowanceRatesBulkDeleteService({
      ids: parsed.data.ids,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
