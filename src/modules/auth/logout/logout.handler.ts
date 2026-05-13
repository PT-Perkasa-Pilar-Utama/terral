import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { logoutService } from "./logout.service";

export function logoutHandler(_req: NextRequest): Response {
  return NextResponse.json(logoutService());
}
