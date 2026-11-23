import { describe, it, expect } from "bun:test";
import {
  resolveVoucherNumber,
  isManualVoucherCode,
  formatManualVoucherCode,
} from "../voucher-number";

describe("voucher-number helpers", () => {
  it("formats primary and additional voucher numbers with VCH- prefix", () => {
    expect(
      resolveVoucherNumber({ id: "v-1", type: "primary", workOrderNumber: "260110-0017" }, []),
    ).toBe("VCH-260110-0017");

    expect(
      resolveVoucherNumber({ id: "v-add-2", type: "additional", workOrderNumber: "260110-0017" }, [
        { id: "v-add-1" },
        { id: "v-add-2" },
      ]),
    ).toBe("VCH-260110-0017-T2");
  });

  it("detects 8-character hexadecimal manual voucher codes case-insensitively", () => {
    expect(isManualVoucherCode("c7a1f9e2")).toBe(true);
    expect(isManualVoucherCode("C7A1F9E2")).toBe(true);
    expect(isManualVoucherCode("v1.uuid.nonce.sig")).toBe(false);
    expect(isManualVoucherCode("c7a1f9e")).toBe(false);
    expect(isManualVoucherCode("c7a1f9ez")).toBe(false);
  });

  it("formats the 8-character uppercase manual voucher code from UUID", () => {
    expect(formatManualVoucherCode("c7a1f9e2-1111-4111-8111-111111111111")).toBe("C7A1F9E2");
  });
});
