import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesLookupService } from "./travel-allowance-rates-lookup.service";
import { travelAllowanceRatesLookupQuerySchema } from "./travel-allowance-rates-lookup.schema";
import { ValidationError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";

export async function travelAllowanceRatesLookupHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const originLocationId = searchParams.get("origin_location_id");
    const destinationLocationId = searchParams.get("destination_location_id");

    const parsed = travelAllowanceRatesLookupQuerySchema.safeParse({
      origin_location_id: originLocationId,
      destination_location_id: destinationLocationId,
    });

    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "query",
        message: issue.message,
      }));
      throw new ValidationError("Data tidak valid", details);
    }

    const result = await travelAllowanceRatesLookupService(parsed.data);
    return NextResponse.json(result);
  } catch (err) {
    return jsonFromUnknown(err);
  }
}
