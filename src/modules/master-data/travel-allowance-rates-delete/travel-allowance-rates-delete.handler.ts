import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesDeleteService } from "./travel-allowance-rates-delete.service";

export function travelAllowanceRatesDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(travelAllowanceRatesDeleteService());
}
