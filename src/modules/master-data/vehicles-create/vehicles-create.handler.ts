import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { vehiclesCreateService } from "./vehicles-create.service";

export function vehiclesCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(vehiclesCreateService());
}
