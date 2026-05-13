import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { customersDeleteService } from "./customers-delete.service";

export function customersDeleteHandler(_req: NextRequest): Response {
  return NextResponse.json(customersDeleteService());
}
