/* eslint-disable unicorn/no-thenable */
/* eslint-disable typescript/no-explicit-any */
import { mock } from "bun:test";
import { mockState } from "./types";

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

// Walks a Drizzle SQL condition tree (nested queryChunks arrays) to find the
// bound value of an `eq(column, value)` fragment for the given column name.
function extractEqValue(node: unknown, columnName: string): string | undefined {
  if (!node || typeof node !== "object") return undefined;
  if (Array.isArray(node)) {
    const idx = node.findIndex(
      (c) => c && typeof c === "object" && (c as { name?: unknown }).name === columnName,
    );
    if (idx !== -1) {
      const valueChunk = node.find(
        (c, i) => i > idx && c && typeof c === "object" && "encoder" in c,
      ) as { value?: unknown } | undefined;
      if (valueChunk) return valueChunk.value as string | undefined;
    }
    for (const item of node) {
      const found = extractEqValue(item, columnName);
      if (found !== undefined) return found;
    }
    return undefined;
  }
  if ("queryChunks" in node && Array.isArray((node as { queryChunks: unknown[] }).queryChunks)) {
    return extractEqValue((node as { queryChunks: unknown[] }).queryChunks, columnName);
  }
  return undefined;
}

mock.module("@/db/client", () => {
  const selectMock = (_fields: unknown) => {
    let selectedTable = "";
    let isNoteQuery = false;
    let isOrderQuery = false;

    const hasFieldInCondition = (obj: any, fieldName: string): boolean => {
      if (!obj || typeof obj !== "object") return false;
      if (obj.name === fieldName) return true;
      if (obj.left && obj.left.name === fieldName) return true;
      if (obj.right && obj.right.name === fieldName) return true;
      if (obj.config && obj.config.left && obj.config.left.name === fieldName) return true;
      if (obj.config && obj.config.right && obj.config.right.name === fieldName) return true;
      if (Array.isArray(obj.conditions)) {
        return obj.conditions.some((c: any) => hasFieldInCondition(c, fieldName));
      }
      if (Array.isArray(obj.queryChunks)) {
        return obj.queryChunks.some((c: any) => hasFieldInCondition(c, fieldName));
      }
      return false;
    };

    let lastCondition: unknown;

    const chain = {
      from: (table: unknown) => {
        selectedTable = getTableName(table);
        return chain;
      },
      innerJoin: () => chain,
      leftJoin: () => chain,
      where: (condition: unknown) => {
        lastCondition = condition;
        const chunks =
          condition &&
          typeof condition === "object" &&
          "queryChunks" in condition &&
          Array.isArray(condition.queryChunks)
            ? condition.queryChunks
            : [];

        const hasId =
          chunks.some((c) => hasFieldInCondition(c, "id")) || hasFieldInCondition(condition, "id");

        isNoteQuery =
          chunks.some((c) => hasFieldInCondition(c, "delivery_note_number")) ||
          hasFieldInCondition(condition, "delivery_note_number");
        isOrderQuery =
          chunks.some((c) => hasFieldInCondition(c, "delivery_order_number")) ||
          hasFieldInCondition(condition, "delivery_order_number");

        if (hasId && !isNoteQuery && !isOrderQuery) {
          isNoteQuery = false;
          isOrderQuery = false;
        }

        return chain;
      },
      limit: (_n: number) => chain,
      then: (onfulfilled: (value: any) => any) => {
        let result: any[] = [];
        if (selectedTable === "travel_allowance_rates") {
          mockState.lastRateQueryCategoryId = extractEqValue(lastCondition, "vehicle_category_id");
          result = mockState.mockRates;
        } else if (selectedTable === "vehicles") {
          result = mockState.mockVehicleCategoryId
            ? [{ vehicleCategoryId: mockState.mockVehicleCategoryId }]
            : [];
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
            const settle = () => {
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
            };
            return {
              returning: async () => {
                settle();
                return [];
              },
              then: (onfulfilled: (value: any) => any) => {
                settle();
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
