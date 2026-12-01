/* eslint-disable unicorn/no-thenable */
import { mock } from "bun:test";

// ── mock data states ───────────────────────────────────────────────────
export type MockVoucher = {
  id: string;
  workOrderId: string;
  type: "primary" | "additional";
  amount: string;
  qrToken: string;
  status: "active" | "invalidated" | "redeemed";
  reprintCount?: number;
  issuedAt?: Date;
};

export type MockWorkOrder = {
  id: string;
  workOrderNumber?: string;
  orderDate?: string;
  driverId: string;
  vehicleId: string;
  destinationLocationId: string;
};

export type MockDriver = {
  id: string;
  name: string;
};

export type MockVehicle = {
  id: string;
  plateNumber: string;
};

export type MockLocation = {
  id: string;
  name: string;
};

export type MockState = {
  vouchers: MockVoucher[];
  workOrders: MockWorkOrder[];
  drivers: MockDriver[];
  vehicles: MockVehicle[];
  locations: MockLocation[];
  reset(): void;
};

export const mockState: MockState = {
  vouchers: [],
  workOrders: [],
  drivers: [],
  vehicles: [],
  locations: [],
  reset(): void {
    this.vouchers = [];
    this.workOrders = [];
    this.drivers = [];
    this.vehicles = [];
    this.locations = [];
  },
};

// ── mock qrcode ────────────────────────────────────────────────────────
mock.module("qrcode", () => ({
  default: {
    toString: mock((url: string) => {
      return Promise.resolve(`<svg data-url="${url}"></svg>`);
    }),
    toBuffer: mock((_url: string) => {
      // Minimal valid 1x1 transparent PNG bytes for pdf-lib embedPng
      const minimalPngBase64 =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
      return Promise.resolve(Buffer.from(minimalPngBase64, "base64"));
    }),
  },
}));

// ── Drizzle mock helpers ───────────────────────────────────────────────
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

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === "object" && val !== null;
}

function extractConditionFilters(
  condition: unknown,
  filters: Record<string, unknown> = {},
): Record<string, unknown> {
  if (!condition) return filters;
  if (isRecord(condition)) {
    if (condition.queryChunks && Array.isArray(condition.queryChunks)) {
      let currentColumn: string | null = null;
      for (const chunk of condition.queryChunks) {
        if (isRecord(chunk)) {
          if ("name" in chunk && typeof chunk.name === "string") {
            currentColumn = chunk.name;
          } else if ("value" in chunk && currentColumn) {
            if (!Array.isArray(chunk.value)) {
              filters[currentColumn] = chunk.value;
              currentColumn = null;
            }
          } else if (chunk.queryChunks) {
            extractConditionFilters(chunk, filters);
          }
        }
      }
    }
  }
  return filters;
}

// ── mock db/client (Drizzle mock builder) ──────────────────────────────
export const mockSelect = mock((_fields: unknown) => {
  let targetTable: unknown = null;
  let targetCondition: unknown = null;

  const chain = {
    from: (table: unknown) => {
      targetTable = table;
      return chain;
    },
    innerJoin: () => {
      return chain;
    },
    where: (condition: unknown) => {
      targetCondition = condition;
      return chain;
    },
    orderBy: () => {
      return chain;
    },
    limit: async (_n: number) => {
      const tableName = getTableName(targetTable);
      const filters = extractConditionFilters(targetCondition);

      if (tableName === "vouchers") {
        let results = [...mockState.vouchers];

        if (filters.id) {
          results = results.filter((r) => r.id === filters.id);
        }
        if (filters.type) {
          results = results.filter((r) => r.type === filters.type);
        }
        if (filters.work_order_id) {
          results = results.filter((r) => r.workOrderId === filters.work_order_id);
        }

        results.sort((a, b) => {
          const repA = a.reprintCount ?? 0;
          const repB = b.reprintCount ?? 0;
          if (repA !== repB) return repB - repA;

          const dateA = a.issuedAt ? new Date(a.issuedAt).getTime() : 0;
          const dateB = b.issuedAt ? new Date(b.issuedAt).getTime() : 0;
          return dateB - dateA;
        });

        return results;
      }

      if (tableName === "work_orders") {
        const woId = filters.id;
        const wo = mockState.workOrders.find((r) => r.id === woId);
        if (!wo) return [];

        const driver = mockState.drivers.find((r) => r.id === wo.driverId);
        const vehicle = mockState.vehicles.find((r) => r.id === wo.vehicleId);
        const loc = mockState.locations.find((r) => r.id === wo.destinationLocationId);

        if (!driver || !vehicle || !loc) return [];

        return [
          {
            workOrderNumber: wo.workOrderNumber ?? "260110-0017",
            orderDate: wo.orderDate ?? "2026-01-10",
            driverName: driver.name,
            vehiclePlate: vehicle.plateNumber,
            destinationName: loc.name,
          },
        ];
      }

      return [];
    },
  };
  return chain;
});

mock.module("@/db/client", () => ({
  db: {
    select: mockSelect,
  },
}));
