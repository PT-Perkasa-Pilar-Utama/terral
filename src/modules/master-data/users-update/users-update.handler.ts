import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { usersUpdateService } from "./users-update.service";

export function usersUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(usersUpdateService());
}
