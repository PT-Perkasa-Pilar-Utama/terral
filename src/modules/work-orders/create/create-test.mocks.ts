import { mock } from "bun:test";

type CreateMockState = {
  mockRates: Array<Record<string, unknown>>;
  mockWorkOrders: Array<Record<string, unknown>>;
  mockVouchers: Array<Record<string, unknown>>;
  forceDeliveryNoteExists: boolean;
  forceDeliveryOrderExists: boolean;
  mockVehicleCategoryId: string | null;
  lastRateQueryCategoryId: string | undefined;
};

export const mockState: CreateMockState = {
  mockRates: [],
  mockWorkOrders: [],
  mockVouchers: [],
  forceDeliveryNoteExists: false,
  forceDeliveryOrderExists: false,
  mockVehicleCategoryId: null,
  lastRateQueryCategoryId: undefined,
};

// Reset function to clear mock states between tests
export function resetMockState(): void {
  mockState.mockRates = [];
  mockState.mockWorkOrders = [];
  mockState.mockVouchers = [];
  mockState.forceDeliveryNoteExists = false;
  mockState.forceDeliveryOrderExists = false;
  mockState.mockVehicleCategoryId = null;
  mockState.lastRateQueryCategoryId = undefined;
  mockAuditLog.mockClear();
  mockRedisIncr.mockClear();
  mockRedisExpire.mockClear();
  mockSignQrToken.mockClear();
  mockInvalidateCacheNamespace.mockClear();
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

import { auditLogs } from "@/db/schema/audit";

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
  auditService: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    log: async (tx: unknown, input: any) => {
      mockAuditLog(tx, input);
      if (tx && typeof tx === "object" && "insert" in tx) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const insertable = tx as any;
        await insertable.insert(auditLogs).values(input);
      }
    },
  },
}));

// Mock Redis client
export const mockRedisIncr = mock(() => Promise.resolve(1));
export const mockRedisExpire = mock(() => Promise.resolve(1));
export const mockRedisGet = mock(() => Promise.resolve<string | null>(null));
export const mockRedisSet = mock(() => Promise.resolve("OK"));
mock.module("@/lib/redis", () => ({
  redis: {
    incr: mockRedisIncr,
    expire: mockRedisExpire,
    get: mockRedisGet,
    set: mockRedisSet,
  },
}));

// Mock QR signing
export const mockSignQrToken = mock(() => Promise.resolve("mocked-qr-token"));
mock.module("@/lib/qr", () => ({
  signQrToken: mockSignQrToken,
  verifyQrToken: mock(async () => ({ voucherId: "voucher-uuid", nonce: "nonce" })),
  newNonce: mock(() => "mocked-nonce"),
}));

// Mock cache invalidation
export const mockInvalidateCacheNamespace = mock((_pattern: string) => Promise.resolve());
mock.module("@/lib/cache", () => ({
  getCached: mock(() => Promise.resolve(null)),
  setCached: mock(() => Promise.resolve()),
  invalidateCacheNamespace: mockInvalidateCacheNamespace,
  invalidateCascadeCache: mock(() => Promise.resolve()),
}));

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

// Mock db client
mock.module("@/db/client", () => {
  const selectMock = (_fields: unknown) => {
    return {
      from: (table: unknown) => {
        return {
          where: (condition: unknown) => {
            return {
              limit: async (_n: number) => {
                const tableName = getTableName(table);
                if (tableName === "travel_allowance_rates") {
                  mockState.lastRateQueryCategoryId = extractEqValue(
                    condition,
                    "vehicle_category_id",
                  );
                  return mockState.mockRates;
                }
                if (tableName === "vehicles") {
                  return mockState.mockVehicleCategoryId
                    ? [{ vehicleCategoryId: mockState.mockVehicleCategoryId }]
                    : [];
                }
                if (tableName === "work_orders") {
                  const results: Array<{ id: string }> = [];

                  const chunks =
                    condition &&
                    typeof condition === "object" &&
                    "queryChunks" in condition &&
                    Array.isArray(condition.queryChunks)
                      ? condition.queryChunks
                      : [];

                  const isNoteQuery = chunks.some(
                    (c) =>
                      c &&
                      typeof c === "object" &&
                      "name" in c &&
                      c.name === "delivery_note_number",
                  );
                  const isOrderQuery = chunks.some(
                    (c) =>
                      c &&
                      typeof c === "object" &&
                      "name" in c &&
                      c.name === "delivery_order_number",
                  );

                  if (isNoteQuery && mockState.forceDeliveryNoteExists) {
                    results.push({ id: "existing-id" });
                  } else if (isOrderQuery && mockState.forceDeliveryOrderExists) {
                    results.push({ id: "existing-id" });
                  }
                  return results;
                }
                return [];
              },
            };
          },
        };
      },
    };
  };

  const insertMock = (table: unknown) => {
    return {
      values: (data: Record<string, unknown>) => {
        const mockPromise = Promise.resolve();
        const chain = {
          onConflictDoUpdate: () => {
            return {
              returning: async () => [{ nextNumber: 2 }],
            };
          },
          returning: async () => {
            const tableName = getTableName(table);
            const row = { id: crypto.randomUUID(), ...data };
            if (tableName === "work_orders") {
              mockState.mockWorkOrders.push(row);
            } else if (tableName === "vouchers") {
              mockState.mockVouchers.push(row);
            }
            return [row];
          },
        };
        return Object.assign(mockPromise, chain);
      },
    };
  };

  const dbMock = {
    select: selectMock,
    insert: insertMock,
    transaction: async (cb: (tx: unknown) => Promise<unknown>) => {
      const txMock = {
        select: selectMock,
        insert: insertMock,
      };
      return cb(txMock);
    },
  };

  return {
    db: dbMock,
  };
});
