import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesUpdateService } from "./travel-allowance-rates-update.service";

export function travelAllowanceRatesUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(travelAllowanceRatesUpdateService());
}
