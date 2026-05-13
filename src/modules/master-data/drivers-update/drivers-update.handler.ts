import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { driversUpdateService } from "./drivers-update.service";

export function driversUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(driversUpdateService());
}
