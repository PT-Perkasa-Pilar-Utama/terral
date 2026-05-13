import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesListService } from "./travel-allowance-rates-list.service";

export function travelAllowanceRatesListHandler(_req: NextRequest): Response {
  return NextResponse.json(travelAllowanceRatesListService());
}
