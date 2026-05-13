import { describe, it, expect } from "bun:test";
import { additionalVoucherReprintService } from "./additional-voucher-reprint.service";
import { MOCK_RESPONSE } from "./additional-voucher-reprint.schema";

describe("additionalVoucherReprintService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(additionalVoucherReprintService()).toEqual(MOCK_RESPONSE);
  });
});
