import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { locationsListService } from "./locations-list.service";

export function locationsListHandler(_req: NextRequest): Response {
  return NextResponse.json(locationsListService());
}
