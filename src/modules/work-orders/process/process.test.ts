import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NotFoundError, InvalidTransitionError, UnprocessableEntityError } from "@/lib/errors";
import { workOrders, workOrderAttachments, workOrderVolumes, vouchers } from "@/db/schema";

let mockWorkOrder: {
  id: string;
  status: string;
  workOrderNumber: string;
  orderType: string;
  vehicleType: string;
} | null = null;

let mockAttachments: { id: string; category: string }[] = [];
let mockActiveVouchers: { id: string; status: string }[] = [];
let mockVoucherUpdates: { status?: string; invalidatedAt?: Date }[] = [];
let mockVolumeInserted: unknown | null = null;
let mockUpdatedWoStatus: string | null = null;
let mockUpdatedWoDisplayNumber: string | null = null;

const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});

// Mock database client queries via mock.module
mock.module("@/db/client", () => {
  let lastTable: unknown = null;

  const chain = {
    select: () => chain,
    from: (table: unknown) => {
      lastTable = table;
      return chain;
    },
    where: () => {
      let result: unknown = mockAttachments;
      if (lastTable === workOrders) {
        result = mockWorkOrder ? [mockWorkOrder] : [];
      } else if (lastTable === workOrderAttachments) {
        result = mockAttachments;
      } else if (lastTable === vouchers) {
        result = mockActiveVouchers;
      }
      const promise = Promise.resolve(result);
      return Object.assign(promise, {
        limit: () => Promise.resolve(result),
        for: () => Promise.resolve(result),
        returning: () => {
          return [
            {
              id: mockWorkOrder?.id ?? "",
              status: mockUpdatedWoStatus ?? "done",
              displayNumber: mockUpdatedWoDisplayNumber ?? "",
              completedAt: new Date(),
            },
          ];
        },
      });
    },
    insert: (table: unknown) => {
      lastTable = table;
      return chain;
    },
    values: (val: unknown) => {
      if (lastTable === workOrderVolumes) {
        mockVolumeInserted = val;
      }
      const promise = Promise.resolve(chain);
      return Object.assign(promise, {
        returning: () => Promise.resolve([]),
      });
    },
    update: (table: unknown) => {
      lastTable = table;
      return chain;
    },
    set: (val: { status?: string; displayNumber?: string; invalidatedAt?: Date }) => {
      if (lastTable === vouchers) {
        mockVoucherUpdates.push(val);
      } else {
        if (val.status) mockUpdatedWoStatus = val.status;
        if (val.displayNumber) mockUpdatedWoDisplayNumber = val.displayNumber;
      }
      return chain;
    },
  };
  return {
    db: {
      ...chain,
      transaction: (fn: (tx: unknown) => unknown) => fn(chain),
    },
  };
});

const { processService } = await import("./process.service");

mock.module("@/modules/audit/audit.service", () => ({
  auditService: {
    log: mockAuditLog,
  },
}));

describe("processService", () => {
  beforeEach(() => {
    mockWorkOrder = null;
    mockAttachments = [];
    mockActiveVouchers = [];
    mockVoucherUpdates = [];
    mockVolumeInserted = null;
    mockUpdatedWoStatus = null;
    mockUpdatedWoDisplayNumber = null;
    mockAuditLog.mockClear();
  });

  const BASE_REQUEST = {
    workOrderId: "wo-uuid-123",
    actorId: "actor-uuid",
    ipAddress: "127.0.0.1",
    volume: {
      volume_unit: "ton" as const,
      density_tons: 1.4,
      density_m3: 1,
      loading_volume_tons: 35,
      unloading_volume_tons: 34,
    },
  };

  it("throws NotFoundError if work order does not exist", async () => {
    mockWorkOrder = null;
    await expect(processService(BASE_REQUEST)).rejects.toThrow(NotFoundError);
  });

  it("throws InvalidTransitionError if current status is not ready_to_process", async () => {
    mockWorkOrder = {
      id: "wo-uuid-123",
      status: "ongoing",
      workOrderNumber: "260110-0017",
      orderType: "trucking_material",
      vehicleType: "internal",
    };
    await expect(processService(BASE_REQUEST)).rejects.toThrow(InvalidTransitionError);
  });

  it("throws UnprocessableEntityError ATTACHMENT_CATEGORY_MISSING if mandatory attachments are missing", async () => {
    mockWorkOrder = {
      id: "wo-uuid-123",
      status: "ready_to_process",
      workOrderNumber: "260110-0017",
      orderType: "trucking_material",
      vehicleType: "internal",
    };
    mockAttachments = [
      { id: "att-1", category: "surat_jalan_perusahaan" },
      { id: "att-2", category: "surat_jalan_asal" },
    ];
    await expect(processService(BASE_REQUEST)).rejects.toThrow(UnprocessableEntityError);
  });

  it("successfully processes work order and computes volume conversions + display number", async () => {
    mockWorkOrder = {
      id: "wo-uuid-123",
      status: "ready_to_process",
      workOrderNumber: "260110-0017",
      orderType: "trucking_material",
      vehicleType: "internal",
    };
    mockAttachments = [
      { id: "att-1", category: "surat_jalan_perusahaan" },
      { id: "att-2", category: "surat_jalan_asal" },
      { id: "att-3", category: "surat_penjualan_asal" },
      { id: "att-4", category: "surat_penerimaan_tujuan" },
    ];

    const result = await processService(BASE_REQUEST);

    expect(result.status).toBe("done");
    expect(result.display_number).toBe("TM.INT.260110-0017");
    expect(mockUpdatedWoStatus).toBe("done");
    expect(mockUpdatedWoDisplayNumber).toBe("TM.INT.260110-0017");

    // Conversion verification (35 / 1.4 = 25; 34 / 1.4 = 24.286; diff = 1; diff/density = 0.714)
    expect(mockVolumeInserted).toEqual({
      workOrderId: "wo-uuid-123",
      volumeUnit: "ton",
      densityTons: "1.4",
      densityM3: "1",
      loadingVolumeTons: "35",
      unloadingVolumeTons: "34",
      loadingVolumeM3: "25",
      unloadingVolumeM3: "24.286",
      volumeDifferenceTons: "-1",
      volumeDifferenceM3: "-0.714",
    });

    expect(mockVoucherUpdates).toHaveLength(0);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditPayload = mockAuditLog.mock.calls[0]?.[1];
    expect(auditPayload).toEqual({
      userId: "actor-uuid",
      module: "work_orders",
      entityType: "work_order",
      entityId: "wo-uuid-123",
      action: "process",
      beforeState: { id: "wo-uuid-123", status: "ready_to_process" },
      afterState: {
        id: "wo-uuid-123",
        status: "done",
        displayNumber: "TM.INT.260110-0017",
      },
      ipAddress: "127.0.0.1",
    });
  });

  it("auto-invalidates active primary and additional vouchers and records per-voucher audit logs", async () => {
    mockWorkOrder = {
      id: "wo-uuid-123",
      status: "ready_to_process",
      workOrderNumber: "260110-0017",
      orderType: "trucking_material",
      vehicleType: "internal",
    };
    mockAttachments = [
      { id: "att-1", category: "surat_jalan_perusahaan" },
      { id: "att-2", category: "surat_jalan_asal" },
      { id: "att-3", category: "surat_penjualan_asal" },
      { id: "att-4", category: "surat_penerimaan_tujuan" },
    ];
    mockActiveVouchers = [
      { id: "voucher-primary-1", status: "active" },
      { id: "voucher-additional-1", status: "active" },
    ];

    const result = await processService(BASE_REQUEST);

    expect(result.status).toBe("done");
    expect(mockVoucherUpdates).toHaveLength(2);
    expect(mockVoucherUpdates[0]?.status).toBe("invalidated");
    expect(mockVoucherUpdates[0]?.invalidatedAt).toBeInstanceOf(Date);
    expect(mockVoucherUpdates[1]?.status).toBe("invalidated");
    expect(mockVoucherUpdates[1]?.invalidatedAt).toBeInstanceOf(Date);

    expect(mockAuditLog).toHaveBeenCalledTimes(3);
    expect(mockAuditLog.mock.calls[1]?.[1]).toEqual({
      userId: "actor-uuid",
      module: "work_orders",
      entityType: "voucher",
      entityId: "voucher-primary-1",
      action: "update",
      beforeState: { id: "voucher-primary-1", status: "active" },
      afterState: { id: "voucher-primary-1", status: "invalidated" },
      ipAddress: "127.0.0.1",
    });
    expect(mockAuditLog.mock.calls[2]?.[1]).toEqual({
      userId: "actor-uuid",
      module: "work_orders",
      entityType: "voucher",
      entityId: "voucher-additional-1",
      action: "update",
      beforeState: { id: "voucher-additional-1", status: "active" },
      afterState: { id: "voucher-additional-1", status: "invalidated" },
      ipAddress: "127.0.0.1",
    });
  });

  it("leaves already-redeemed and previously-invalidated vouchers untouched (no active vouchers returned)", async () => {
    mockWorkOrder = {
      id: "wo-uuid-123",
      status: "ready_to_process",
      workOrderNumber: "260110-0017",
      orderType: "trucking_material",
      vehicleType: "internal",
    };
    mockAttachments = [
      { id: "att-1", category: "surat_jalan_perusahaan" },
      { id: "att-2", category: "surat_jalan_asal" },
      { id: "att-3", category: "surat_penjualan_asal" },
      { id: "att-4", category: "surat_penerimaan_tujuan" },
    ];
    mockActiveVouchers = [];

    const result = await processService(BASE_REQUEST);

    expect(result.status).toBe("done");
    expect(mockVoucherUpdates).toHaveLength(0);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
  });
});
