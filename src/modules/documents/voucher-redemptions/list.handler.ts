import type { NextRequest } from "next/server";
import { voucherRedemptionsListRequestSchema } from "./list.schema";
import { listVoucherRedemptionsService } from "./list.service";
import { jsonOk, jsonError, jsonFromUnknown } from "@/lib/http";
import type { AuthUser } from "@/middleware/auth";

export async function listVoucherRedemptionsHandler(
  req: NextRequest,
  _user: AuthUser,
): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") || undefined;
    const date_from = searchParams.get("date_from") || undefined;
    const date_to = searchParams.get("date_to") || undefined;
    const date_field = searchParams.get("date_field") || undefined;
    const page = searchParams.get("page") || undefined;
    const limit = searchParams.get("limit") || undefined;

    const parsed = voucherRedemptionsListRequestSchema.safeParse({
      q,
      date_from,
      date_to,
      date_field,
      page,
      limit,
    });

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return jsonError("VALIDATION_ERROR", "Data tidak valid", 400, details);
    }

    const data = await listVoucherRedemptionsService(parsed.data);
    return jsonOk(data);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
