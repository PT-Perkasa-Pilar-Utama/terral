import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { workOrderPrintService } from "./work-order-print.service";

export function workOrderPrintHandler(_req: NextRequest): Response {
  return NextResponse.json(workOrderPrintService());
}
