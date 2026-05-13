import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { voucherPrintService } from "./voucher-print.service";

export function voucherPrintHandler(_req: NextRequest): Response {
  return NextResponse.json(voucherPrintService());
}
