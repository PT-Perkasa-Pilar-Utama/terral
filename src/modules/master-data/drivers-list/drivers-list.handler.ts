import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { driversListService } from "./drivers-list.service";

export function driversListHandler(_req: NextRequest): Response {
  return NextResponse.json(driversListService());
}
