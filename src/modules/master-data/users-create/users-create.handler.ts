import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { usersCreateService } from "./users-create.service";

export function usersCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(usersCreateService());
}
