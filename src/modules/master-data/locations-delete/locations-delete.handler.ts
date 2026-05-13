import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { locationsDeleteService } from "./locations-delete.service";

export function locationsDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(locationsDeleteService());
}
