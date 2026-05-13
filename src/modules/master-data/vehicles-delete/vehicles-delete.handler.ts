import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { vehiclesDeleteService } from "./vehicles-delete.service";

export function vehiclesDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(vehiclesDeleteService());
}
