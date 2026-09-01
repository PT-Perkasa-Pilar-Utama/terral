import { describe, it, expect } from "bun:test";
import { getRecordLabel, formatValue } from "./audit.utils";
import type { AuditLogWithRelations } from "./audit.repository";

describe("audit.utils", () => {
  describe("formatValue", () => {
    it("returns '-' for null and undefined", () => {
      expect(formatValue("field", null)).toBe("-");
      expect(formatValue("field", undefined)).toBe("-");
    });

    it("formats booleans in Indonesian", () => {
      expect(formatValue("isActive", true)).toBe("Ya");
      expect(formatValue("isActive", false)).toBe("Tidak");
    });

    it("formats amount fields as Rupiah currency", () => {
      expect(formatValue("travelAllowanceAmount", 500000)).toBe("Rp 500.000");
      expect(formatValue("amount", "100000")).toBe("Rp 100.000");
    });
  });

  describe("getRecordLabel", () => {
    const baseRow: AuditLogWithRelations = {
      id: "log-1",
      module: "master_data",
      entityType: "driver",
      entityId: "driver-1",
      action: "update",
      beforeState: null,
      afterState: null,
      ipAddress: null,
      createdAt: new Date(),
      user: null,
      workOrderDisplayNumber: null,
      workOrderNumber: null,
      driverName: null,
      driverCode: null,
      vehiclePlate: null,
      locationName: null,
      locationCode: null,
      materialName: null,
      materialCode: null,
      customerName: null,
      customerCode: null,
      supplierName: null,
      supplierCode: null,
    };

    it("strips soft delete suffix for driver entity", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "driver",
          driverName: "Yusuf_d_1712345678",
        }),
      ).toBe("Yusuf");
    });

    it("strips soft delete suffix for vehicle entity", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "vehicle",
          vehiclePlate: "B 9898 AKK_d_1712345678",
        }),
      ).toBe("B 9898 AKK");
    });

    it("strips soft delete suffix for location entity", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "location",
          locationName: "Ciamis_d_1712345678",
        }),
      ).toBe("Ciamis");
    });

    it("strips soft delete suffix for material entity", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "material",
          materialCode: "SCR-B_d_1712345678",
        }),
      ).toBe("SCR-B");
    });

    it("strips soft delete suffix for customer entity", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "customer",
          customerCode: "PBI_d_1712345678",
        }),
      ).toBe("PBI");
    });

    it("strips soft delete suffix for supplier entity", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "supplier",
          supplierName: "PT Pasir Jaya_d_1712345678",
        }),
      ).toBe("PT Pasir Jaya");
    });

    it("strips soft delete suffix from fallback snapshot state", () => {
      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "vehicle",
          vehiclePlate: null,
          afterState: { plateNumber: "D 1234 XYZ_d_1712345678" },
        }),
      ).toBe("D 1234 XYZ");

      expect(
        getRecordLabel({
          ...baseRow,
          entityType: "customer",
          customerName: null,
          customerCode: null,
          beforeState: { code: "CUST01_d_1712345678" },
        }),
      ).toBe("CUST01");
    });
  });
});
