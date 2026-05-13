import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { voucherRedeemService } from "./voucher-redeem.service";

export function voucherRedeemHandler(_req: NextRequest): Response {
  return NextResponse.json(voucherRedeemService());
}
