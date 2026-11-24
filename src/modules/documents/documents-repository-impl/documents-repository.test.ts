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
    offset: () => queryMock,
    // eslint-disable-next-line unicorn/no-thenable
    then: (resolve: (val: unknown) => void) => resolve(mockDbSelectResult),
  };

  return {
    db: {
      select: () => queryMock,
    },
  };
});

const { getWorkOrderPrintDetail } = await import("./work-order-print.queries");
const { findWorkOrderPrintDetails } = await import("./voucher-print.queries");
const { findGlobalVoucherRedemptions } = await import("./voucher-redemptions.queries");
const { findVoucherScanDetails, findActiveVouchersByCodePrefix } =
  await import("./voucher-scan.queries");

describe("documents-repository-impl soft-delete normalization", () => {
  beforeEach(() => {
    mockDbSelectResult = [];
  });

  it("normalizes soft-deleted master data in getWorkOrderPrintDetail", async () => {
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
        hasTravelAllowance: false,
        travelAllowanceAmount: "0.00",
        vehicleType: "internal",
        customer: { id: "cust-1", inisial: "PBI", name: "PT PBI" },
        material: { id: "mat-1", code: "SCR-B_d_1712345678", name: "Screening B" },
        originLocation: { id: "loc-1", name: "Ciamis_d_1712345678" },
        destinationLocation: { id: "loc-2", name: "Cianjur_d_1712345678" },
        vehicle: { id: "veh-1", plateNumber: "B 9898 AKK_d_1712345678" },
        driver: { id: "drv-1", name: "Yusuf_d_1712345678" },
        additionalVoucher: null,
      },
    ];

    const result = await getWorkOrderPrintDetail("wo-1");
    expect(result).not.toBeNull();
    expect(result?.material?.code).toBe("SCR-B");
    expect(result?.originLocation.name).toBe("Ciamis");
    expect(result?.destinationLocation.name).toBe("Cianjur");
    expect(result?.vehicle.plateNumber).toBe("B 9898 AKK");
    expect(result?.driver.name).toBe("Yusuf");
  });

  it("normalizes soft-deleted master data in findWorkOrderPrintDetails", async () => {
    mockDbSelectResult = [
      {
        workOrderNumber: "260110-0017",
        orderDate: "2026-01-10",
        driverName: "Yusuf_d_1712345678",
        vehiclePlate: "B 9898 AKK_d_1712345678",
        destinationName: "Cianjur_d_1712345678",
      },
    ];

    const result = await findWorkOrderPrintDetails("wo-1");
    expect(result).not.toBeUndefined();
    expect(result?.workOrderNumber).toBe("260110-0017");
    expect(result?.orderDate).toBe("2026-01-10");
    expect(result?.driverName).toBe("Yusuf");
    expect(result?.vehiclePlate).toBe("B 9898 AKK");
    expect(result?.destinationName).toBe("Cianjur");
  });

  it("normalizes soft-deleted receivedByName in findGlobalVoucherRedemptions", async () => {
    mockDbSelectResult = [
      {
        id: "v-1",
        workOrderId: "wo-1",
        type: "primary",
        amount: "500000.00",
        status: "redeemed",
        issuedAt: new Date(),
        redeemedAt: new Date(),
        workOrderNumber: "260110-0017",
        receivedByName: "Yusuf_d_1712345678",
        redeemedByName: "Admin",
      },
    ];

    const result = await findGlobalVoucherRedemptions({ limit: 10, offset: 0 });
    expect(result).toHaveLength(1);
    expect(result[0]?.receivedByName).toBe("Yusuf");
  });

  it("normalizes soft-deleted master data in findVoucherScanDetails", async () => {
    mockDbSelectResult = [
      {
        id: "v-1",
        type: "primary",
        status: "active",
        amount: "500000.00",
        qrToken: "qr-token-123",
        driverName: "Yusuf_d_1712345678",
        vehiclePlate: "B 9898 AKK_d_1712345678",
        originLocationName: "Ciamis_d_1712345678",
        destinationLocationName: "Cianjur_d_1712345678",
        printedAt: new Date(),
      },
    ];

    const result = await findVoucherScanDetails(undefined, "v-1");
    expect(result).not.toBeUndefined();
    expect(result?.driverName).toBe("Yusuf");
    expect(result?.vehiclePlate).toBe("B 9898 AKK");
    expect(result?.originLocationName).toBe("Ciamis");
    expect(result?.destinationLocationName).toBe("Cianjur");
  });

  it("normalizes soft-deleted master data in findActiveVouchersByCodePrefix", async () => {
    mockDbSelectResult = [
      {
        id: "a1b2c3d4-0000-0000-0000-000000000001",
        type: "primary",
        status: "active",
        amount: "500000.00",
        qrToken: "qr-token-123",
        driverName: "Yusuf_d_1712345678",
        vehiclePlate: "B 9898 AKK_d_1712345678",
        originLocationName: "Ciamis_d_1712345678",
        destinationLocationName: "Cianjur_d_1712345678",
        printedAt: new Date(),
      },
    ];

    const result = await findActiveVouchersByCodePrefix(undefined, "A1B2C3D4");
    expect(result).toHaveLength(1);
    expect(result[0]?.driverName).toBe("Yusuf");
    expect(result[0]?.vehiclePlate).toBe("B 9898 AKK");
    expect(result[0]?.originLocationName).toBe("Ciamis");
    expect(result[0]?.destinationLocationName).toBe("Cianjur");
  });
});
