import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { customersCreateService } from "./customers-create.service";

export function customersCreateHandler(_req: NextRequest): Response {
  return NextResponse.json(customersCreateService());
}
