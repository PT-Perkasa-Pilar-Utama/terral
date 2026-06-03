/* eslint-disable unicorn/no-thenable */
/* eslint-disable typescript/no-explicit-any */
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

type UpdateMockState = {
  mockWorkOrder: MockWorkOrderDetail | null;
  forceDeliveryNoteExists: boolean;
  forceDeliveryOrderExists: boolean;
  mockRates: Array<Record<string, unknown>>;
  updateFieldsCalled: Record<string, unknown> | null;
  invalidateVoucherCalled: string | null;
  updateVoucherAmountCalled: { id: string; amount: string } | null;
  insertVoucherCalled: Record<string, unknown> | null;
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
};

export function resetMockState(): void {
  mockState.mockWorkOrder = null;
  mockState.forceDeliveryNoteExists = false;
  mockState.forceDeliveryOrderExists = false;
  mockState.mockRates = [];
  mockState.updateFieldsCalled = null;
  mockState.invalidateVoucherCalled = null;
  mockState.updateVoucherAmountCalled = null;
  mockState.insertVoucherCalled = null;
  mockAuditLog.mockClear();
  mockSignQrToken.mockClear();
}

function getTableName(table: unknown): string {
  if (table && (typeof table === "object" || typeof table === "function")) {
    const symbols = Object.getOwnPropertySymbols(table);
    const nameSymbol = symbols.find((s) => s.toString() === "Symbol(drizzle:Name)");
    if (nameSymbol && nameSymbol in table) {
      const val = Reflect.get(table, nameSymbol);
      if (typeof val === "string") return val;
    }
  }
  return "";
}

// Mock database client
mock.module("@/db/client", () => {
  const selectMock = (_fields: unknown) => {
    let selectedTable = "";
    let isNoteQuery = false;
    let isOrderQuery = false;

    const chain = {
      from: (table: unknown) => {
        selectedTable = getTableName(table);
        return chain;
      },
      innerJoin: () => chain,
      leftJoin: () => chain,
      where: (condition: unknown) => {
        const chunks =
          condition &&
          typeof condition === "object" &&
          "queryChunks" in condition &&
          Array.isArray(condition.queryChunks)
            ? condition.queryChunks
            : [];

        // Check if condition is looking for a delivery note number
        isNoteQuery = chunks.some(
          (c) => c && typeof c === "object" && "name" in c && c.name === "delivery_note_number",
        );
        isOrderQuery = chunks.some(
          (c) => c && typeof c === "object" && "name" in c && c.name === "delivery_order_number",
        );

        // Safe checks for direct eq() or similar Drizzle operators
        const hasFieldInCondition = (obj: any, fieldName: string): boolean => {
          if (!obj || typeof obj !== "object") return false;
          // Direct check
          if (obj.name === fieldName) return true;
          // check obj.left / obj.right
          if (obj.left && obj.left.name === fieldName) return true;
          if (obj.right && obj.right.name === fieldName) return true;
          // Drizzle sql expression or similar object structure check
          if (obj.config && obj.config.left && obj.config.left.name === fieldName) return true;
          if (obj.config && obj.config.right && obj.config.right.name === fieldName) return true;
          // check if it's an operator array (and/or/etc)
          if (Array.isArray(obj.conditions)) {
            return obj.conditions.some((c: any) => hasFieldInCondition(c, fieldName));
          }
          // check recursively inside nested queryChunks
          if (Array.isArray(obj.queryChunks)) {
            return obj.queryChunks.some((c: any) => hasFieldInCondition(c, fieldName));
          }
          return false;
        };

        isNoteQuery =
          chunks.some((c) => hasFieldInCondition(c, "delivery_note_number")) ||
          hasFieldInCondition(condition, "delivery_note_number");
        isOrderQuery =
          chunks.some((c) => hasFieldInCondition(c, "delivery_order_number")) ||
          hasFieldInCondition(condition, "delivery_order_number");
        const hasId =
          chunks.some((c) => hasFieldInCondition(c, "id")) || hasFieldInCondition(condition, "id");

        if (hasId && !isNoteQuery && !isOrderQuery) {
          // General lookup by ID (findWorkOrderDetailById)
          isNoteQuery = false;
          isOrderQuery = false;
        }

        return chain;
      },
      limit: (_n: number) => chain,
      then: (onfulfilled: (value: any) => any) => {
        let result: any[] = [];
        if (selectedTable === "travel_allowance_rates") {
          result = mockState.mockRates;
        } else if (selectedTable === "work_orders") {
          if (isNoteQuery) {
            result = mockState.forceDeliveryNoteExists ? [{ id: "existing-id" }] : [];
          } else if (isOrderQuery) {
            result = mockState.forceDeliveryOrderExists ? [{ id: "existing-id" }] : [];
          } else if (mockState.mockWorkOrder) {
            const wo = mockState.mockWorkOrder;
            result = [
              {
                id: wo.id,
                workOrderNumber: wo.workOrderNumber,
                displayNumber: wo.displayNumber,
                status: wo.status,
                orderDate: wo.orderDate,
                orderType: wo.orderType,
                deliveryNoteNumber: wo.deliveryNoteNumber,
                deliveryOrderNumber: wo.deliveryOrderNumber,
                hasTravelAllowance: wo.hasTravelAllowance,
                travelAllowanceAmount: wo.travelAllowanceAmount,
                createdAt: wo.createdAt,
                updatedAt: wo.updatedAt,
                completedAt: wo.completedAt,
                vehicleType: wo.vehicleType,
                customer: wo.customer,
                material: wo.material,
                originLocation: wo.originLocation,
                destinationLocation: wo.destinationLocation,
                vehicle: wo.vehicle,
                driver: wo.driver,
                primaryVoucher: wo.primaryVoucher,
                additionalVoucher: wo.additionalVoucher,
                volume: wo.volume,
              },
            ];
          }
        }
        return Promise.resolve(onfulfilled(result));
      },
    };
    return chain;
  };

  const updateMock = (table: unknown) => {
    const tableName = getTableName(table);
    let targetId = "";
    const chain = {
      set: (fields: Record<string, unknown>) => {
        return {
          where: (condition: unknown) => {
            if (
              condition &&
              typeof condition === "object" &&
              "left" in condition &&
              condition.left &&
              typeof condition.left === "object" &&
              "value" in condition.left
            ) {
              targetId = String(condition.left.value);
            }
            return {
              returning: async () => {
                if (tableName === "work_orders") {
                  mockState.updateFieldsCalled = fields;
                } else if (tableName === "vouchers") {
                  if (fields.status === "invalidated") {
                    mockState.invalidateVoucherCalled = targetId || "voucher-1";
                  } else if (fields.amount !== undefined) {
                    mockState.updateVoucherAmountCalled = {
                      id: targetId || "voucher-1",
                      amount: String(fields.amount),
                    };
                  }
                }
                return [];
              },
              then: (onfulfilled: (value: any) => any) => {
                if (tableName === "work_orders") {
                  mockState.updateFieldsCalled = fields;
                } else if (tableName === "vouchers") {
                  if (fields.status === "invalidated") {
                    mockState.invalidateVoucherCalled = targetId || "voucher-1";
                  } else if (fields.amount !== undefined) {
                    mockState.updateVoucherAmountCalled = {
                      id: targetId || "voucher-1",
                      amount: String(fields.amount),
                    };
                  }
                }
                return Promise.resolve(onfulfilled([]));
              },
            };
          },
        };
      },
    };
    return chain;
  };

  const insertMock = (table: unknown) => {
    const tableName = getTableName(table);
    const chain = {
      values: (data: Record<string, unknown>) => {
        return {
          returning: async () => {
            if (tableName === "vouchers") {
              mockState.insertVoucherCalled = data;
            }
            return [data];
          },
        };
      },
    };
    return chain;
  };

  const dbMock = {
    select: selectMock,
    update: updateMock,
    insert: insertMock,
    transaction: async <T>(cb: (tx: unknown) => Promise<T>): Promise<T> => {
      const txMock = {
        select: selectMock,
        update: updateMock,
        insert: insertMock,
      };
      return cb(txMock);
    },
  };

  return {
    db: dbMock,
  };
});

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
}));
