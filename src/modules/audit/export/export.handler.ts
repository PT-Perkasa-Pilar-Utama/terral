import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { exportService } from "./export.service";

export function exportHandler(_req: NextRequest): Response {
  return NextResponse.json(exportService());
}
