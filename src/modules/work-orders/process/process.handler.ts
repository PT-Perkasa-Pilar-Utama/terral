import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { processService } from "./process.service";

export function processHandler(_req: NextRequest): Response {
  return NextResponse.json(processService());
}
