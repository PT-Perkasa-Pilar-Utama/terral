import { describe, it, expect } from "bun:test";
import { ValidationError } from "@/lib/errors";
import { customerCreateSchema, supplierCreateSchema } from "./master-data.schema";
import {
  isUniqueConstraintViolation,
  parseSequenceCodeNumber,
  validateGapFillingCode,
} from "./master-data-code.helper";

describe("master-data-code.helper", () => {
  it("parses 4-digit customer and supplier sequence numbers", () => {
    expect(parseSequenceCodeNumber("CUST0001", "CUST")).toBe(1);
    expect(parseSequenceCodeNumber("cust0042", "CUST")).toBe(42);
    expect(parseSequenceCodeNumber("SUPP0099", "SUPP")).toBe(99);
    expect(parseSequenceCodeNumber("CUST0001", "SUPP")).toBeNull();
    expect(parseSequenceCodeNumber("BAD", "CUST")).toBeNull();
  });

  it("validates valid gap-filling code strictly below nextNumber", async () => {
    const code = await validateGapFillingCode({
      inputCode: " cust0003 ",
      prefix: "CUST",
      getNextCode: async () => "CUST0005",
    });
    expect(code).toBe("CUST0003");
  });

  it("rejects zero or invalid code numbers with ValidationError", async () => {
    await expect(
      validateGapFillingCode({
        inputCode: "CUST0000",
        prefix: "CUST",
        getNextCode: async () => "CUST0005",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("rejects code >= nextNumber with ValidationError", async () => {
    await expect(
      validateGapFillingCode({
        inputCode: "SUPP0005",
        prefix: "SUPP",
        getNextCode: async () => "SUPP0005",
      }),
    ).rejects.toThrow(ValidationError);

    await expect(
      validateGapFillingCode({
        inputCode: "SUPP0006",
        prefix: "SUPP",
        getNextCode: async () => "SUPP0005",
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("detects Bun.SQL PostgresError unique constraint violations across .cause chain", () => {
    const bunSqlErr = Object.assign(new Error("duplicate key value violates unique constraint"), {
      code: "ERR_POSTGRES_SERVER_ERROR",
      errno: "23505",
      constraint: "ux_customers_code",
    });
    const drizzleErr = Object.assign(new Error("Failed query"), { cause: bunSqlErr });

    expect(isUniqueConstraintViolation(drizzleErr, "ux_customers_code")).toBe(true);
    expect(isUniqueConstraintViolation(drizzleErr, "ux_suppliers_code")).toBe(false);
    expect(isUniqueConstraintViolation(new Error("other"), "ux_customers_code")).toBe(false);
  });

  it("normalizes and validates optional sequence codes in create schemas", () => {
    const emptyCustomer = customerCreateSchema.parse({
      code: "   ",
      name: "PT Contoh",
      inisial: "CTH",
      category: "Perusahaan",
    });
    expect(emptyCustomer.code).toBeUndefined();

    const lowerCustomer = customerCreateSchema.parse({
      code: "cust0002",
      name: "PT Contoh",
      inisial: "CTH",
      category: "Perusahaan",
    });
    expect(lowerCustomer.code).toBe("CUST0002");

    const invalidCustomer = customerCreateSchema.safeParse({
      code: "INVALID",
      name: "PT Contoh",
      inisial: "CTH",
      category: "Perusahaan",
    });
    expect(invalidCustomer.success).toBe(false);
    if (!invalidCustomer.success) {
      expect(invalidCustomer.error.issues[0]?.message).toBe(
        "Format Kode ID Pelanggan tidak valid (contoh: CUST0001)",
      );
    }

    const invalidSupplier = supplierCreateSchema.safeParse({
      code: "CUST0001",
      name: "PT Pemasok",
      inisial: "PMS",
      category: "Perusahaan",
    });
    expect(invalidSupplier.success).toBe(false);
    if (!invalidSupplier.success) {
      expect(invalidSupplier.error.issues[0]?.message).toBe(
        "Format Kode ID Pemasok tidak valid (contoh: SUPP0001)",
      );
    }
  });
});
