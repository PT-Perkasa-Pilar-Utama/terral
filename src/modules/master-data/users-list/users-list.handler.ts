import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { usersListService } from "./users-list.service";

export function usersListHandler(_req: NextRequest): Response {
  return NextResponse.json(usersListService());
}
