import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { usersForceLogoutService } from "./users-force-logout.service";

export function usersForceLogoutHandler(_req: NextRequest): Response {
  return NextResponse.json(usersForceLogoutService());
}
