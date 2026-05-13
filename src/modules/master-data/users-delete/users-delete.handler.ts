import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { usersDeleteService } from "./users-delete.service";

export function usersDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(usersDeleteService());
}
