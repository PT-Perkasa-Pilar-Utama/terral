import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { detailService } from "./detail.service";

export function detailHandler(_req: NextRequest): Response {
  return NextResponse.json(detailService());
}
