import { mock } from "bun:test";

export type MockWorkOrderDetail = {
  id: string;
  workOrderNumber: string;
  displayNumber: string | null;
  status: "ongoing" | "ready_to_process" | "done";
  orderDate: string;
  orderType: "trucking_material" | "trucking_only";
  deliveryNoteNumber: string;
  deliveryOrderNumber: string | null;
  hasTravelAllowance: boolean;
  travelAllowanceAmount: string;
  createdAt: Date;
  updatedAt: Date | null;
  completedAt: Date | null;
  vehicleType: "internal" | "external";
  customer: { id: string; code: string; name: string };
  material: { id: string; code: string; name: string } | null;
  originLocation: { id: string; name: string };
  destinationLocation: { id: string; name: string };
  vehicle: { id: string; plateNumber: string };
  driver: { id: string; name: string };
  primaryVoucher: {
    id: string;
    status: "active" | "invalidated" | "redeemed";
    reprintCount: number;
    qrToken: string;
    issuedAt: Date | null;
    redeemedAt: Date | null;
  } | null;
  additionalVoucher: {
    id: string;
    status: "active" | "invalidated" | "redeemed";
    amount: string | null;
    issuedAt: Date | null;
  } | null;
  volume: Record<string, unknown> | null;
};

export type UpdateMockState = {
  mockWorkOrder: MockWorkOrderDetail | null;
  forceDeliveryNoteExists: boolean;
  forceDeliveryOrderExists: boolean;
  mockRates: Array<Record<string, unknown>>;
  updateFieldsCalled: Record<string, unknown> | null;
  invalidateVoucherCalled: string | null;
  updateVoucherAmountCalled: { id: string; amount: string } | null;
  insertVoucherCalled: Record<string, unknown> | null;
  mockVehicleCategoryId: string | null;
  lastRateQueryCategoryId: string | undefined;
};

export const mockState: UpdateMockState = {
  mockWorkOrder: null,
  forceDeliveryNoteExists: false,
  forceDeliveryOrderExists: false,
  mockRates: [],
  updateFieldsCalled: null,
  invalidateVoucherCalled: null,
  updateVoucherAmountCalled: null,
  insertVoucherCalled: null,
  mockVehicleCategoryId: null,
  lastRateQueryCategoryId: undefined,
};

// Mock audit service
export const mockAuditLog = mock(
  (
    _tx: unknown,
    _input: {
      userId: string | null;
      module: string;
      entityType: string;
      entityId: string;
      action: string;
      beforeState: Record<string, unknown> | null;
      afterState: Record<string, unknown> | null;
      ipAddress: string | null;
    },
  ) => Promise.resolve(),
);
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

// Mock QR token signing
export const mockSignQrToken = mock(() => Promise.resolve("mocked-qr-token"));
mock.module("@/lib/qr", () => ({
  signQrToken: mockSignQrToken,
  verifyQrToken: mock(async () => ({ voucherId: "voucher-uuid", nonce: "nonce" })),
  newNonce: mock(() => "mocked-nonce"),
}));

// Mock Redis
export const mockRedisDel = mock(() => Promise.resolve());
mock.module("@/lib/redis", () => ({
  redis: {
    del: mockRedisDel,
  },
}));

export function resetMockState(): void {
  mockState.mockWorkOrder = null;
  mockState.forceDeliveryNoteExists = false;
  mockState.forceDeliveryOrderExists = false;
  mockState.mockRates = [];
  mockState.updateFieldsCalled = null;
  mockState.invalidateVoucherCalled = null;
  mockState.updateVoucherAmountCalled = null;
  mockState.insertVoucherCalled = null;
  mockState.mockVehicleCategoryId = null;
  mockState.lastRateQueryCategoryId = undefined;
  mockAuditLog.mockClear();
  mockSignQrToken.mockClear();
  mockRedisDel.mockClear();
}
