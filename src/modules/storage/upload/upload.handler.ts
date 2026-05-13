import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { uploadService } from "./upload.service";

export function uploadHandler(_req: NextRequest): Response {
  return NextResponse.json(uploadService());
}
