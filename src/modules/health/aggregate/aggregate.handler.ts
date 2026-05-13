import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { aggregateHealthService } from "./aggregate.service";

export async function aggregateHealthHandler(_req: NextRequest): Promise<Response> {
  return NextResponse.json(await aggregateHealthService());
}
