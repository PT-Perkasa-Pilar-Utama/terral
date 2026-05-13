import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { presignedService } from "./presigned.service";

export function presignedHandler(_req: NextRequest): Response {
  return NextResponse.json(presignedService());
}
