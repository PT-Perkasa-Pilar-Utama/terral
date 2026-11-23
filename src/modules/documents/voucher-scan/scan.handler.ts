import type { NextRequest } from "next/server";
import { voucherScanRequestSchema } from "./scan.schema";
import { voucherScanService } from "./scan.service";
import { jsonOk, jsonError, jsonFromUnknown } from "@/lib/http";
import type { AuthUser } from "@/middleware/auth";

export async function voucherScanHandler(req: NextRequest, user: AuthUser): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const t = searchParams.get("t") || "";

    const parsed = voucherScanRequestSchema.safeParse({ t });
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return jsonError("VALIDATION_ERROR", "Data tidak valid", 400, details);
    }

    const data = await voucherScanService(parsed.data.t, user.id);
    return jsonOk(data);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
