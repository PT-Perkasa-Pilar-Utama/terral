import type { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";
import { jsonOk, jsonFromUnknown, ipFromRequest } from "@/lib/http";
import { ValidationError } from "@/lib/errors";
import { travelAllowanceRatesCreateRequestSchema } from "./travel-allowance-rates-create.schema";
import { travelAllowanceRatesCreateService } from "./travel-allowance-rates-create.service";

export async function travelAllowanceRatesCreateHandler(
  req: NextRequest,
  user: AuthUser,
): Promise<Response> {
  try {
    const json = await req.json();
    const parsed = travelAllowanceRatesCreateRequestSchema.safeParse(json);

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const ipAddress = ipFromRequest(req) || null;

    const result = await travelAllowanceRatesCreateService({
      payload: parsed.data,
      actorId: user.id,
      ipAddress,
    });

    return jsonOk(result, 201);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
