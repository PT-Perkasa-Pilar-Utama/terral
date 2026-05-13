import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { listService } from "./list.service";

export function listHandler(_req: NextRequest): Response {
  return NextResponse.json(listService());
}
