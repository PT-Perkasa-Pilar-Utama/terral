import { describe, it, expect } from "bun:test";
import { voucherRedeemService } from "./voucher-redeem.service";
import { MOCK_RESPONSE } from "./voucher-redeem.schema";

describe("voucherRedeemService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(voucherRedeemService()).toEqual(MOCK_RESPONSE);
  });
});
