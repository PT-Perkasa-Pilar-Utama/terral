import { describe, it, expect } from "bun:test";
import { additionalVoucherPrintService } from "./additional-voucher-print.service";
import { MOCK_RESPONSE } from "./additional-voucher-print.schema";

describe("additionalVoucherPrintService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(additionalVoucherPrintService()).toEqual(MOCK_RESPONSE);
  });
});
