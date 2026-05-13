import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { additionalTravelAllowanceService } from "./additional-travel-allowance.service";

export function additionalTravelAllowanceHandler(_req: NextRequest): Response {
  return NextResponse.json(additionalTravelAllowanceService());
}
