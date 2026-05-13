import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { refreshService } from "./refresh.service";

export function refreshHandler(_req: NextRequest): Response {
  return NextResponse.json(refreshService());
}
