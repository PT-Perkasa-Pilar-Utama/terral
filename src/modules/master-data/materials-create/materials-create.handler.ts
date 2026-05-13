import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { materialsCreateService } from "./materials-create.service";

export function materialsCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(materialsCreateService());
}
