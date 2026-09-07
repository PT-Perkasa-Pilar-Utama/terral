import { describe, it, expect, mock, beforeEach } from "bun:test";

let mockDbSelectResult: Record<string, unknown>[] = [];

mock.module("@/db/client", () => {
  const queryMock = {
    from: () => queryMock,
    innerJoin: () => queryMock,
    leftJoin: () => queryMock,
    where: () => queryMock,
    orderBy: () => queryMock,
    limit: () => queryMock,
    // eslint-disable-next-line unicorn/no-thenable
    then: (resolve: (val: unknown) => void) => resolve(mockDbSelectResult),
  };

  return {
    db: {
      select: () => queryMock,
      insert: () => ({ values: () => ({ returning: () => Promise.resolve([]) }) }),
      update: () => ({ set: () => ({ where: () => Promise.resolve() }) }),
    },
  };
});

const { findWorkOrderDetailById } = await import("./work-order.queries");
const { findVoucherRedemptionsByWorkOrderId } = await import("./voucher.queries");

describe("work-order.queries and voucher.queries soft-delete normalization", () => {
  beforeEach(() => {
    mockDbSelectResult = [];
  });

  it("normalizes soft-deleted master data fields in findWorkOrderDetailById", async () => {
    mockDbSelectResult = [
      {
        id: "wo-1",
        workOrderNumber: "260110-0017",
        displayNumber: "TM.INT.260110-0017",
        status: "ongoing",
        orderDate: "2026-01-10",
        orderType: "trucking_material",
        deliveryNoteNumber: "2600018",
        deliveryOrderNumber: "260006",
        hasTravelAllowance: true,
        travelAllowanceAmount: "500000.00",
        createdAt: new Date(),
        updatedAt: null,
        completedAt: null,
        vehicleType: "internal",
        customer: {
          id: "cust-1",
          code: "PBI_d_1712345678",
          name: "PT Pembangunan Berkah Indonesia",
        },
        material: {
          id: "mat-1",
          code: "SCR-B_d_1712345678",
          name: "Screening Item B",
        },
        originLocation: {
          id: "loc-1",
          name: "Ciamis_d_1712345678",
        },
        destinationLocation: {
          id: "loc-2",
          name: "Cianjur_d_1712345678",
        },
        vehicle: {
          id: "veh-1",
          plateNumber: "B 9898 AKK_d_1712345678",
        },
        driver: {
          id: "drv-1",
          name: "Yusuf_d_1712345678",
        },
        primaryVoucher: null,
        additionalVoucher: null,
        volume: null,
      },
    ];

    const result = await findWorkOrderDetailById("wo-1");
    expect(result).not.toBeNull();
    expect(result?.customer.code).toBe("PBI");
    expect(result?.material?.code).toBe("SCR-B");
    expect(result?.originLocation.name).toBe("Ciamis");
    expect(result?.destinationLocation.name).toBe("Cianjur");
    expect(result?.vehicle.plateNumber).toBe("B 9898 AKK");
    expect(result?.driver.name).toBe("Yusuf");
  });

  it("normalizes soft-deleted driver receivedByName in findVoucherRedemptionsByWorkOrderId", async () => {
    mockDbSelectResult = [
      {
        id: "voucher-1",
        type: "primary",
        amount: "500000.00",
        reprintCount: 0,
        issuedAt: new Date(),
        status: "redeemed",
        redeemedAt: new Date(),
        redeemedByName: "Admin",
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf_d_1712345678",
      },
    ];

    const result = await findVoucherRedemptionsByWorkOrderId("wo-1");
    expect(result).toHaveLength(1);
    expect(result[0]?.receivedByName).toBe("Yusuf");
  });
});
