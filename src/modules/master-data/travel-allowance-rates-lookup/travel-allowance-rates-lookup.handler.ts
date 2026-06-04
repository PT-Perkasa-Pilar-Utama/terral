import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesLookupService } from "./travel-allowance-rates-lookup.service";
import { travelAllowanceRatesLookupQuerySchema } from "./travel-allowance-rates-lookup.schema";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { ValidationError, DomainError } from "@/lib/errors";
import { jsonFromUnknown } from "@/lib/http";

export async function travelAllowanceRatesLookupHandler(req: NextRequest): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);

    const parsed = travelAllowanceRatesLookupQuerySchema.safeParse({
      origin_location_id: searchParams.get("origin_location_id") || undefined,
      destination_location_id: searchParams.get("destination_location_id") || undefined,
      vehicle_category_id: searchParams.get("vehicle_category_id") || undefined,
      vehicle_id: searchParams.get("vehicle_id") || undefined,
      plate_number: searchParams.get("plate_number") || undefined,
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
