import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { additionalVoucherPrintService } from "./additional-voucher-print.service";

export function additionalVoucherPrintHandler(_req: NextRequest): Response {
  return NextResponse.json(additionalVoucherPrintService());
}
