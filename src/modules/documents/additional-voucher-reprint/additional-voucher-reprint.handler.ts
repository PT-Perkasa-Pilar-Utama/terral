import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { additionalVoucherReprintService } from "./additional-voucher-reprint.service";

export function additionalVoucherReprintHandler(_req: NextRequest): Response {
  return NextResponse.json(additionalVoucherReprintService());
}
