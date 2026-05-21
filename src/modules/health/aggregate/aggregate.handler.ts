import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { aggregateHealthService } from "./aggregate.service";

export async function aggregateHealthHandler(_req: NextRequest): Promise<Response> {
  const result = await aggregateHealthService();
  return NextResponse.json(result, { status: result.data.status === "ok" ? 200 : 503 });
}
