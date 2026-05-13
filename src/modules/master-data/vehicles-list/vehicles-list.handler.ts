import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { vehiclesListService } from "./vehicles-list.service";

export function vehiclesListHandler(_req: NextRequest): Response {
  return NextResponse.json(vehiclesListService());
}
