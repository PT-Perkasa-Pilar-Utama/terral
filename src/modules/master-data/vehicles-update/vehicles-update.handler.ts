import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { vehiclesUpdateService } from "./vehicles-update.service";

export function vehiclesUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(vehiclesUpdateService());
}
