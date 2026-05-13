import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { driversCreateService } from "./drivers-create.service";

export function driversCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(driversCreateService());
}
