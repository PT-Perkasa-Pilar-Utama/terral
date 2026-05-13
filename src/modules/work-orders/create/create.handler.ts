import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createService } from "./create.service";

export function createHandler(_req: NextRequest): Response {
  return NextResponse.json(createService());
}
