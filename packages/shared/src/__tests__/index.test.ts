import { describe, it, expect } from "bun:test";
import {
  roleSchema,
  workOrderStatusSchema,
  orderTypeSchema,
  vehicleTypeSchema,
  voucherTypeSchema,
  voucherStatusSchema,
  attachmentCategorySchema,
  locationTypeSchema,
  ORDER_TYPE_PREFIX,
  VEHICLE_TYPE_PREFIX,
  VOUCHER_STATUS_PILL_LABEL,
  MANDATORY_ATTACHMENT_CATEGORIES,
  WORK_ORDER_NUMBER_PATTERN,
  DISPLAY_NUMBER_PATTERN,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "../index";

describe("role enum", () => {
  it("accepts the four documented roles", () => {
    expect(roleSchema.parse("fieldman_1")).toBe("fieldman_1");
    expect(roleSchema.parse("fieldman_2")).toBe("fieldman_2");
    expect(roleSchema.parse("super_admin")).toBe("super_admin");
    expect(roleSchema.parse("cashier")).toBe("cashier");
  });

  it("rejects unknown roles", () => {
    expect(roleSchema.safeParse("fieldman_99").success).toBe(false);
  });
});

describe("work order status enum", () => {
  it("accepts the three states from the SPK state machine", () => {
    expect(workOrderStatusSchema.parse("ongoing")).toBe("ongoing");
    expect(workOrderStatusSchema.parse("ready_to_process")).toBe("ready_to_process");
    expect(workOrderStatusSchema.parse("done")).toBe("done");
  });
});

describe("display number prefix tables", () => {
  it("ORDER_TYPE_PREFIX is TM or TO per AC-09.09", () => {
    expect(ORDER_TYPE_PREFIX.trucking_material).toBe("TM");
    expect(ORDER_TYPE_PREFIX.trucking_only).toBe("TO");
  });

  it("VEHICLE_TYPE_PREFIX is INT or EXT per AC-09.09", () => {
    expect(VEHICLE_TYPE_PREFIX.internal).toBe("INT");
    expect(VEHICLE_TYPE_PREFIX.external).toBe("EXT");
  });

  it("composed prefix matches DISPLAY_NUMBER_PATTERN for every combination", () => {
    for (const ot of orderTypeSchema.options) {
      for (const vt of vehicleTypeSchema.options) {
        const composed = `${ORDER_TYPE_PREFIX[ot]}.${VEHICLE_TYPE_PREFIX[vt]}.260110-0017`;
        expect(DISPLAY_NUMBER_PATTERN.test(composed)).toBe(true);
      }
    }
  });
});

describe("voucher state machine labels", () => {
  it("uses 'Terbayar' for redeemed, 'Belum Terbayar' for active, and 'Dibatalkan' for invalidated", () => {
    expect(VOUCHER_STATUS_PILL_LABEL.redeemed).toBe("Terbayar");
    expect(VOUCHER_STATUS_PILL_LABEL.active).toBe("Belum Terbayar");
    expect(VOUCHER_STATUS_PILL_LABEL.invalidated).toBe("Dibatalkan");
  });

  it("voucher type enum accepts primary and additional", () => {
    expect(voucherTypeSchema.parse("primary")).toBe("primary");
    expect(voucherTypeSchema.parse("additional")).toBe("additional");
  });

  it("voucher status enum accepts active, invalidated, redeemed", () => {
    for (const s of ["active", "invalidated", "redeemed"] as const) {
      expect(voucherStatusSchema.parse(s)).toBe(s);
    }
  });
});

describe("attachment categories", () => {
  it("includes the four mandatory categories", () => {
    expect(MANDATORY_ATTACHMENT_CATEGORIES).toEqual([
      "surat_jalan_perusahaan",
      "surat_jalan_asal",
      "surat_penjualan_asal",
      "surat_penerimaan_tujuan",
    ]);
  });

  it("attachmentCategorySchema accepts the four mandatories plus 'others'", () => {
    for (const c of [...MANDATORY_ATTACHMENT_CATEGORIES, "others"] as const) {
      expect(attachmentCategorySchema.parse(c)).toBe(c);
    }
  });
});

describe("location type enum", () => {
  it("matches the AC-02.04 set", () => {
    expect(locationTypeSchema.options).toEqual(["origin", "destination", "bidirectional"]);
  });
});

describe("constants", () => {
  it("WORK_ORDER_NUMBER_PATTERN matches YYMMDD-XXXX", () => {
    expect(WORK_ORDER_NUMBER_PATTERN.test("260110-0017")).toBe(true);
    expect(WORK_ORDER_NUMBER_PATTERN.test("260110-17")).toBe(false);
    expect(WORK_ORDER_NUMBER_PATTERN.test("2026-01-10-0017")).toBe(false);
  });

  it("ALLOWED_ATTACHMENT_MIME_TYPES is the canonical list", () => {
    expect(new Set(ALLOWED_ATTACHMENT_MIME_TYPES)).toEqual(
      new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]),
    );
  });

  it("ACCESS_COOKIE_NAME is terral_access", () => {
    expect(ACCESS_COOKIE_NAME).toBe("terral_access");
  });

  it("REFRESH_COOKIE_NAME is terral_refresh", () => {
    expect(REFRESH_COOKIE_NAME).toBe("terral_refresh");
  });
});
