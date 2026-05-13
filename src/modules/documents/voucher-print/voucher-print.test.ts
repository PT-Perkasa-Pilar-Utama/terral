import { describe, it, expect } from "bun:test";
import { voucherPrintService } from "./voucher-print.service";
import { MOCK_RESPONSE } from "./voucher-print.schema";

describe("voucherPrintService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(voucherPrintService()).toEqual(MOCK_RESPONSE);
  });
});
