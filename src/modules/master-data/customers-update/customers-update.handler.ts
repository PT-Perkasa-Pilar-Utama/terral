import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { customersUpdateService } from "./customers-update.service";

export function customersUpdateHandler(_req: NextRequest): Response {
  return NextResponse.json(customersUpdateService());
}
