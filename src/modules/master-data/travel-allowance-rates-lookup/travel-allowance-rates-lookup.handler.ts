import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesLookupService } from "./travel-allowance-rates-lookup.service";

export function travelAllowanceRatesLookupHandler(_req: NextRequest): Response {
  return NextResponse.json(travelAllowanceRatesLookupService());
}
