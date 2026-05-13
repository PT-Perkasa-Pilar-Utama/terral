import { describe, it, expect } from "bun:test";
import { voucherReprintService } from "./voucher-reprint.service";
import { MOCK_RESPONSE } from "./voucher-reprint.schema";

describe("voucherReprintService (Sprint-0 scaffold)", () => {
  it("returns MOCK_RESPONSE verbatim", () => {
    expect(voucherReprintService()).toEqual(MOCK_RESPONSE);
  });
});
