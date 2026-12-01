import { describe, it, expect } from "bun:test";
import {
  users,
  suppliers,
  categories,
  customers,
  materials,
  locations,
  vehicles,
  drivers,
  travelAllowanceRates,
  workOrders,
  workOrderVolumes,
  workOrderAttachments,
  vouchers,
  voucherRedemptions,
  auditLogs,
  workOrderDailyCounters,
} from "@/db/schema";
import type {
  UserRow,
  SupplierRow,
  CategoryRow,
  WorkOrderRow,
  VoucherRow,
  AuditLogRow,
} from "@/db/schema";
import { getTableName } from "drizzle-orm";

describe("schema metadata", () => {
  it("exposes every table from docs/technical-specs/06-data-model.md", () => {
    const expected: string[] = [
      "users",
      "suppliers",
      "categories",
      "customers",
      "materials",
      "locations",
      "vehicles",
      "drivers",
      "travel_allowance_rates",
      "work_orders",
      "work_order_volumes",
      "work_order_attachments",
      "vouchers",
      "voucher_redemptions",
      "audit_logs",
      "work_order_daily_counters",
    ];

    const actual: string[] = [
      getTableName(users),
      getTableName(suppliers),
      getTableName(categories),
      getTableName(customers),
      getTableName(materials),
      getTableName(locations),
      getTableName(vehicles),
      getTableName(drivers),
      getTableName(travelAllowanceRates),
      getTableName(workOrders),
      getTableName(workOrderVolumes),
      getTableName(workOrderAttachments),
      getTableName(vouchers),
      getTableName(voucherRedemptions),
      getTableName(auditLogs),
      getTableName(workOrderDailyCounters),
    ];

    expect(actual).toEqual(expected);
  });
});

describe("schema $inferSelect row types", () => {
  // These are compile-time assertions: if the schema columns drift from the
  // spec, this test file fails to typecheck and the verification gate fails.
  it("UserRow has the documented columns", () => {
    const row: UserRow = {
      id: "u",
      name: "n",
      username: "u1",
      passwordHash: "h",
      role: "fieldman_1",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    expect(row.id).toBe("u");
  });

  it("SupplierRow has the documented columns", () => {
    const row: SupplierRow = {
      id: "s",
      code: "SUPP0001",
      name: "n",
      inisial: "BMI",
      categoryId: "cat-uuid",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    expect(row.id).toBe("s");
  });

  it("CategoryRow has the documented columns", () => {
    const row: CategoryRow = {
      id: "cat",
      type: "vehicle",
      name: "DTT GENJO",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    expect(row.id).toBe("cat");
  });

  it("WorkOrderRow includes the optional timestamps and display number", () => {
    const row: WorkOrderRow = {
      id: "wo",
      workOrderNumber: "260110-0017",
      displayNumber: null,
      orderDate: "2026-01-10",
      orderDateSetAt: null,
      orderType: "trucking_material",
      customerId: "c",
      materialId: null,
      originLocationId: "lo",
      destinationLocationId: "ld",
      vehicleType: "internal",
      vehicleId: "v",
      driverId: "d",
      deliveryNoteNumber: "2600018",
      deliveryOrderNumber: null,
      hasTravelAllowance: true,
      travelAllowanceAmount: "500000.00",
      status: "ongoing",
      createdBy: "u",
      updatedBy: "u",
      createdAt: new Date(),
      updatedAt: new Date(),
      submittedAt: null,
      completedAt: null,
    };
    expect(row.status).toBe("ongoing");
    expect(row.displayNumber).toBeNull();
  });

  it("VoucherRow has the state-machine columns", () => {
    const row: VoucherRow = {
      id: "v",
      workOrderId: "wo",
      type: "primary",
      amount: "500000.00",
      qrToken: "v1.abc",
      status: "active",
      reprintCount: 0,
      driverId: "d",
      issuedBy: "u",
      issuedAt: new Date(),
      invalidatedAt: null,
      redeemedAt: null,
    };
    expect(row.status).toBe("active");
  });

  it("AuditLogRow allows null user_id (public QR redeem) and null before/after states", () => {
    const row: AuditLogRow = {
      id: "a",
      userId: null,
      module: "documents",
      entityType: "voucher",
      entityId: "v",
      action: "redeem_voucher",
      beforeState: null,
      afterState: { id: "v", status: "redeemed" },
      ipAddress: "203.0.113.42",
      createdAt: new Date(),
    };
    expect(row.userId).toBeNull();
  });
});
