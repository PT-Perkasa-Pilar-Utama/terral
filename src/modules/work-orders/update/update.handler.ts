import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { updateService } from "./update.service";

export function updateHandler(_req: NextRequest): Response {
  return NextResponse.json(updateService());
}
