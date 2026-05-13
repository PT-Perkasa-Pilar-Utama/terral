import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { materialsUpdateService } from "./materials-update.service";

export function materialsUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(materialsUpdateService());
}
