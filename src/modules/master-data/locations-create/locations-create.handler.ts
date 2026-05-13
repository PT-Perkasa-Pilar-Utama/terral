import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { locationsCreateService } from "./locations-create.service";

export function locationsCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(locationsCreateService());
}
