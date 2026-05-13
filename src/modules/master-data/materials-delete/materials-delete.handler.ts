import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { materialsDeleteService } from "./materials-delete.service";

export function materialsDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(materialsDeleteService());
}
