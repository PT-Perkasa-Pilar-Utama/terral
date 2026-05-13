import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { travelAllowanceRatesCreateService } from "./travel-allowance-rates-create.service";

export function travelAllowanceRatesCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(travelAllowanceRatesCreateService());
}
