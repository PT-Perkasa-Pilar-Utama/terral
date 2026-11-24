import { describe, it, expect, beforeEach } from "bun:test";
import { ConflictError, UnprocessableEntityError } from "@/lib/errors";
import type { CreateWorkOrderRequest } from "./create.schema";
import {
  mockState,
  resetMockState,
  mockAuditLog,
  mockSignQrToken,
  mockInvalidateCacheNamespace,
} from "./create-test.mocks";

import type { AuthUser } from "@/middleware/auth";
import { todayJakarta } from "@/lib/utils";

// Import service after mock definitions
const { createWorkOrderService } = await import("./create.service");

const MOCK_ACTOR: AuthUser = {
  id: "user-uuid-1",
  role: "fieldman_1",
  jti: "mock-jti",
};

const VALID_INPUT: CreateWorkOrderRequest = {
  order_date: todayJakarta(),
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
    resetMockState();
  });

  describe("Business checks & uniqueness", () => {
    it("throws ConflictError DUPLICATE_ENTRY when note and order both duplicate", async () => {
      mockState.forceDeliveryNoteExists = true;
      mockState.forceDeliveryOrderExists = true;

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
      mockState.forceDeliveryNoteExists = true;
      mockState.forceDeliveryOrderExists = false;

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
      mockState.forceDeliveryNoteExists = false;
      mockState.forceDeliveryOrderExists = true;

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
      mockState.mockRates = []; // Empty rates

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

    it("resolves the vehicle's category and filters the rate lookup by it", async () => {
      mockState.mockVehicleCategoryId = "category-1";
      mockState.mockRates = [
        {
          id: "rate-1",
          originLocationId: VALID_INPUT.origin_location_id,
          destinationLocationId: VALID_INPUT.destination_location_id,
          vehicleCategoryId: "category-1",
          amount: "700000.00",
          isActive: true,
        },
      ];

      const result = await createWorkOrderService({
        payload: VALID_INPUT,
        actorId: MOCK_ACTOR.id,
        ipAddress: "127.0.0.1",
      });

      expect(result.travelAllowanceAmount).toBe(700000);
      expect(mockState.lastRateQueryCategoryId).toBe("category-1");
    });

    it("falls back to a route-only rate lookup when the vehicle has no resolvable category", async () => {
      mockState.mockVehicleCategoryId = null;
      mockState.mockRates = [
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
        ipAddress: "127.0.0.1",
      });

      expect(result.travelAllowanceAmount).toBe(500000);
      expect(mockState.lastRateQueryCategoryId).toBeUndefined();
    });
  });

  describe("Successful happy path with vouchers and auditing", () => {
    it("creates work order, creates primary voucher, generates QR token, and audit-logs", async () => {
      mockState.mockRates = [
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
      expect(result.primaryVoucherId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
      );
      expect(mockSignQrToken).toHaveBeenCalled();
      expect(mockAuditLog).toHaveBeenCalled();

      // Verify cache invalidation for driver and vehicle namespaces
      expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:drivers:*");
      expect(mockInvalidateCacheNamespace).toHaveBeenCalledWith("mdcache:vehicles:*");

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

    it("returns primaryVoucherId as null when has_travel_allowance is false", async () => {
      const result = await createWorkOrderService({
        payload: { ...VALID_INPUT, has_travel_allowance: false },
        actorId: MOCK_ACTOR.id,
        ipAddress: "192.168.1.1",
      });

      expect(result.travelAllowanceAmount).toBe(0);
      expect(result.primaryVoucherId).toBeNull();
    });
  });
});
