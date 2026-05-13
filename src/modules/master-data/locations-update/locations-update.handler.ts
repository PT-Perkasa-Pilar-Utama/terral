import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { locationsUpdateService } from "./locations-update.service";

export function locationsUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(locationsUpdateService());
}
