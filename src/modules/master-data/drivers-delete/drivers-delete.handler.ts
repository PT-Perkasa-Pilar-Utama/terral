import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { driversDeleteService } from "./drivers-delete.service";

export function driversDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(driversDeleteService());
}
