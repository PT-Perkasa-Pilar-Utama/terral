import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { customersListService } from "./customers-list.service";

export function customersListHandler(_req: NextRequest): Response {
  return NextResponse.json(customersListService());
}
