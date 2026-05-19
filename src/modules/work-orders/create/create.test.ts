import { describe, it, expect, mock, beforeEach } from "bun:test";
import { ConflictError, UnprocessableEntityError } from "@/lib/errors";
import type { CreateWorkOrderRequest } from "./create.schema";

// Setup global mock states
let mockRates: Array<Record<string, unknown>> = [];
let mockWorkOrders: Array<Record<string, unknown>> = [];
let mockVouchers: Array<Record<string, unknown>> = [];
let forceDeliveryNoteExists = false;
let forceDeliveryOrderExists = false;

// Mock audit service
const mockAuditLog = mock(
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

// Mock Redis client
const mockRedisIncr = mock(() => Promise.resolve(1));
const mockRedisExpire = mock(() => Promise.resolve(1));
const mockRedisGet = mock(() => Promise.resolve<string | null>(null));
const mockRedisSet = mock(() => Promise.resolve("OK"));
mock.module("@/lib/redis", () => ({
  redis: {
    incr: mockRedisIncr,
    expire: mockRedisExpire,
    get: mockRedisGet,
    set: mockRedisSet,
  },
}));

// Mock QR signing
const mockSignQrToken = mock(() => Promise.resolve("mocked-qr-token"));
mock.module("@/lib/qr", () => ({
  signQrToken: mockSignQrToken,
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
                  return mockRates;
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

                  if (isNoteQuery && forceDeliveryNoteExists) {
                    results.push({ id: "existing-id" });
                  } else if (isOrderQuery && forceDeliveryOrderExists) {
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
              mockWorkOrders.push(row);
            } else if (tableName === "vouchers") {
              mockVouchers.push(row);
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

// Import service & handler after mock definitions
const { createWorkOrderService } = await import("./create.service");
const { createHandler } = await import("./create.handler");
import { createWorkOrderRequestSchema } from "./create.schema";
import { NextRequest } from "next/server";
import type { AuthUser } from "@/middleware/auth";

const MOCK_ACTOR: AuthUser = {
  id: "user-uuid-1",
  role: "fieldman_1",
  jti: "mock-jti",
};

const VALID_INPUT: CreateWorkOrderRequest = {
  order_date: "2026-01-10",
  order_type: "trucking_material",
  customer_id: "cd1a4e10-2c8b-4a01-9a0d-1d2f00000001",
  material_id: "ab1c4e10-2c8b-4a01-9a0d-1d2f00001001",
  origin_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002001",
  destination_location_id: "d2a4e10f-2c8b-4a01-9a0d-1d2f00002002",
  vehicle_type: "internal",
  vehicle_id: "e3a4e10f-2c8b-4a01-9a0d-1d2f00003001",
  driver_id: "f4a4e10f-2c8b-4a01-9a0d-1d2f00004001",
  delivery_note_number: "2600018",
  delivery_order_number: "260006",
  has_travel_allowance: true,
};

describe("POST /work-orders validations and execution", () => {
  beforeEach(() => {
    mockRates = [];
    mockWorkOrders = [];
    mockVouchers = [];
    forceDeliveryNoteExists = false;
    forceDeliveryOrderExists = false;
    mockAuditLog.mockClear();
    mockRedisIncr.mockClear();
    mockRedisExpire.mockClear();
    mockSignQrToken.mockClear();
  });

  describe("Zod conditional schemas", () => {
    it("fails validation if order_type = 'trucking_material' but material_id is missing", () => {
      const parsed = createWorkOrderRequestSchema.safeParse({
        ...VALID_INPUT,
        material_id: undefined,
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const issue = parsed.error.issues.find((i) => i.path.includes("material_id"));
        expect(issue).toBeDefined();
        expect(issue?.message).toMatch(/Material wajib diisi|Wajib dipilih dari daftar/);
      }
    });

    it("fails validation if order_type = 'trucking_material' but delivery_order_number is missing", () => {
      const parsed = createWorkOrderRequestSchema.safeParse({
        ...VALID_INPUT,
        delivery_order_number: undefined,
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const issue = parsed.error.issues.find((i) => i.path.includes("delivery_order_number"));
        expect(issue).toBeDefined();
        expect(issue?.message).toMatch(/No. DO wajib diisi|Wajib dipilih dari daftar/);
      }
    });

    it("passes validation if order_type = 'trucking_only' and material_id & delivery_order_number are absent", () => {
      const parsed = createWorkOrderRequestSchema.safeParse({
        ...VALID_INPUT,
        order_type: "trucking_only",
        material_id: undefined,
        delivery_order_number: undefined,
      });
      expect(parsed.success).toBe(true);
    });
  });

  describe("Business checks & uniqueness", () => {
    it("throws ConflictError DUPLICATE_ENTRY when note and order both duplicate", async () => {
      forceDeliveryNoteExists = true;
      forceDeliveryOrderExists = true;

      await expect(
        createWorkOrderService({
          payload: VALID_INPUT,
          actorId: MOCK_ACTOR.id,
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new ConflictError("DUPLICATE_ENTRY", "No. Surat Jalan dan No. DO sudah terpakai"),
      );
    });

    it("throws ConflictError DUPLICATE_DELIVERY_NOTE_NUMBER when note duplicates", async () => {
      forceDeliveryNoteExists = true;
      forceDeliveryOrderExists = false;

      await expect(
        createWorkOrderService({
          payload: VALID_INPUT,
          actorId: MOCK_ACTOR.id,
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai"),
      );
    });

    it("throws ConflictError DUPLICATE_DELIVERY_ORDER_NUMBER when order duplicates", async () => {
      forceDeliveryNoteExists = false;
      forceDeliveryOrderExists = true;

      await expect(
        createWorkOrderService({
          payload: VALID_INPUT,
          actorId: MOCK_ACTOR.id,
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai"),
      );
    });
  });

  describe("Rates mapping checks", () => {
    it("throws UnprocessableEntityError TRAVEL_ALLOWANCE_MAPPING_MISSING if has_travel_allowance is true but no active mapping rate exists", async () => {
      mockRates = []; // Empty rates

      await expect(
        createWorkOrderService({
          payload: VALID_INPUT,
          actorId: MOCK_ACTOR.id,
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new UnprocessableEntityError(
          "TRAVEL_ALLOWANCE_MAPPING_MISSING",
          "Tarif uang jalan tidak ditemukan untuk rute ini",
        ),
      );
    });
  });

  describe("Successful happy path with vouchers and auditing", () => {
    it("creates work order, creates primary voucher, generates QR token, and audit-logs", async () => {
      mockRates = [
        {
          id: "rate-1",
          originLocationId: VALID_INPUT.origin_location_id,
          destinationLocationId: VALID_INPUT.destination_location_id,
          amount: "500000.00",
          isActive: true,
        },
      ];

      const result = await createWorkOrderService({
        payload: VALID_INPUT,
        actorId: MOCK_ACTOR.id,
        ipAddress: "192.168.1.1",
      });

      expect(result.status).toBe("ongoing");
      expect(result.travelAllowanceAmount).toBe(500000);
      expect(result.primaryVoucherId).toBeString();
      expect(mockSignQrToken).toHaveBeenCalled();
      expect(mockAuditLog).toHaveBeenCalled();

      // Check the exact audit payload
      const calls = mockAuditLog.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
      const call = calls[0];
      if (!call) {
        throw new Error("Audit log was not called");
      }
      const auditPayload = call[1];
      expect(auditPayload.action).toBe("create");
      expect(auditPayload.module).toBe("work_orders");
      expect(auditPayload.entityType).toBe("work_order");
      expect(auditPayload.userId).toBe(MOCK_ACTOR.id);
      expect(auditPayload.ipAddress).toBe("192.168.1.1");
      expect(auditPayload.beforeState).toBeNull();
      expect(auditPayload.afterState).not.toBeNull();
      if (auditPayload.afterState) {
        expect(auditPayload.afterState.deliveryNoteNumber).toBe("2600018");
        expect(auditPayload.afterState.status).toBe("ongoing");
      }
    });
  });

  describe("createHandler HTTP integration", () => {
    it("returns 201 Created and correct Success envelope on happy path", async () => {
      mockRates = [
        {
          id: "rate-1",
          originLocationId: VALID_INPUT.origin_location_id,
          destinationLocationId: VALID_INPUT.destination_location_id,
          amount: "500000.00",
          isActive: true,
        },
      ];

      const request = new NextRequest("http://localhost:3000/api/v1/work-orders", {
        method: "POST",
        body: JSON.stringify(VALID_INPUT),
        headers: {
          "x-forwarded-for": "203.0.113.42",
        },
      });

      const response = await createHandler(request, MOCK_ACTOR);
      expect(response.status).toBe(201);

      const json = await response.json();
      expect(json.success).toBe(true);
      expect(json.data.work_order_number).toBeDefined();
      expect(json.data.status).toBe("ongoing");
      expect(json.data.travel_allowance_amount).toBe(500000);
      expect(json.data.primary_voucher_id).toBeString();
    });

    it("returns 400 Bad Request and ValidationError details on schema validation failure", async () => {
      const badInput = { ...VALID_INPUT, order_date: "10-01-2026" }; // wrong format

      const request = new NextRequest("http://localhost:3000/api/v1/work-orders", {
        method: "POST",
        body: JSON.stringify(badInput),
      });

      const response = await createHandler(request, MOCK_ACTOR);
      expect([400, 422]).toContain(response.status);

      const json = await response.json();
      expect(json.success).toBe(false);
      expect(["VALIDATION_ERROR", "UNPROCESSABLE_ENTITY"]).toContain(json.error.code);
      expect(json.error.details).toBeDefined();
      expect(json.error.details[0].field).toBe("order_date");
    });
  });
});
