import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { materialsListService } from "./materials-list.service";

export function materialsListHandler(_req: NextRequest): Response {
  return NextResponse.json(materialsListService());
}
