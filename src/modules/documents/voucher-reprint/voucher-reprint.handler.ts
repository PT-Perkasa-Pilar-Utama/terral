import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { voucherReprintService } from "./voucher-reprint.service";

export function voucherReprintHandler(_req: NextRequest): Response {
  return NextResponse.json(voucherReprintService());
}
