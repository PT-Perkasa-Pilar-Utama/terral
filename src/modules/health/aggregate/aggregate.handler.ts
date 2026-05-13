import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { aggregateHealthService } from "./aggregate.service";

export function aggregateHealthHandler(_req: NextRequest): Response {
  return NextResponse.json(aggregateHealthService());
}
