import { describe, it, expect, beforeEach } from "bun:test";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  DomainError,
  UnprocessableEntityError,
} from "@/lib/errors";
import { mockState, resetMockState, mockAuditLog, mockRedisDel } from "./update-test.mocks";
import { BASE_WORK_ORDER } from "./update-test-mocks/fixtures";
import { EDITABLE_FIELDS } from "./update.matrix";

// Import service after mock definitions
const { updateService } = await import("./update.service");

describe("updateService validations and execution", () => {
  beforeEach(() => {
    resetMockState();
  });

  it("throws NotFoundError when the work order does not exist", async () => {
    mockState.mockWorkOrder = null;

    await expect(
      updateService({
        workOrderId: "non-existent-uuid",
        payload: { order_date: "2026-01-11" },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      }),
    ).rejects.toThrow(new NotFoundError("SPK tidak ditemukan"));
  });

  describe("Role-and-Status Matrix Permissions", () => {
    it("rejects Fieldman 1 trying to edit order_type (disallowed field)", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_type: "trucking_only" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 2 trying to edit ongoing work order", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ongoing" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_date: "2026-01-11" },
          actorId: "actor-1",
          actorRole: "fieldman_2",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 2 trying to edit driver_id on ready_to_process status", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ready_to_process" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { driver_id: "drv-2" },
          actorId: "actor-1",
          actorRole: "fieldman_2",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 1 trying to edit ready_to_process status", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ready_to_process" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_date: "2026-01-11" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("allows Super Admin to edit all ongoing fields", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      const result = await updateService({
        workOrderId: "wo-uuid",
        payload: {
          order_type: "trucking_only",
          has_travel_allowance: false,
        },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      });

      expect(result.id).toBe("wo-uuid");
      expect(mockState.updateFieldsCalled).not.toBeNull();
    });

    it("allows Super Admin to edit Section I fields when status is done", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "done" };

      const result = await updateService({
        workOrderId: "wo-uuid",
        payload: {
          order_date: "2026-01-12",
          delivery_note_number: "2600099",
        },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      });

      expect(result.id).toBe("wo-uuid");
      expect(mockState.updateFieldsCalled?.orderDate).toBe("2026-01-12");
      expect(mockState.updateFieldsCalled?.deliveryNoteNumber).toBe("2600099");
      expect(mockState.updateFieldsCalled?.orderDateSetAt).toBeInstanceOf(Date);
    });

    it("rejects Fieldman 1 trying to edit Section I fields when status is done", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "done" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_date: "2026-01-12" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 2 trying to edit Section I fields when status is done", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "done" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_date: "2026-01-12" },
          actorId: "actor-1",
          actorRole: "fieldman_2",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 1 trying to edit order_date in ongoing status", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ongoing" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_date: "2026-01-11" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 1 trying to edit has_travel_allowance in ongoing status", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ongoing" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { has_travel_allowance: false },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Fieldman 2 trying to edit order_date in ready_to_process status", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ready_to_process" };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { order_date: "2026-01-11" },
          actorId: "actor-1",
          actorRole: "fieldman_2",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("allows Fieldman 2 to set delivery_order_number in ready_to_process status when DO is empty/null", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "ready_to_process",
        deliveryOrderNumber: null,
      };

      const result = await updateService({
        workOrderId: "wo-uuid",
        payload: { delivery_order_number: "DO-NEW-999" },
        actorId: "actor-1",
        actorRole: "fieldman_2",
        ipAddress: "127.0.0.1",
      });

      expect(result.id).toBe("wo-uuid");
      expect(mockState.updateFieldsCalled?.deliveryOrderNumber).toBe("DO-NEW-999");
    });

    it("rejects Fieldman 2 setting delivery_order_number in ready_to_process status when DO is already populated", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "ready_to_process",
        deliveryOrderNumber: "260006",
      };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { delivery_order_number: "DO-CHANGE-999" },
          actorId: "actor-1",
          actorRole: "fieldman_2",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("verifies that granting dynamic DO permission does NOT mutate static EDITABLE_FIELDS across calls", async () => {
      expect(EDITABLE_FIELDS.ready_to_process.fieldman_2.has("delivery_order_number")).toBe(false);

      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "ready_to_process",
        deliveryOrderNumber: null,
      };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { delivery_order_number: "DO-TEST-123" },
        actorId: "actor-1",
        actorRole: "fieldman_2",
        ipAddress: "127.0.0.1",
      });

      expect(EDITABLE_FIELDS.ready_to_process.fieldman_2.has("delivery_order_number")).toBe(false);
    });
  });

  describe("Business validation constraints", () => {
    it("throws ConflictError when delivery note number already exists", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.forceDeliveryNoteExists = true;

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { delivery_note_number: "2600099" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai"),
      );
    });

    it("throws ConflictError when delivery order number already exists", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.forceDeliveryOrderExists = true;

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { delivery_order_number: "2600099" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai"),
      );
    });

    it("throws ValidationError when trucking_material order lacks material_id or delivery_order_number", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { material_id: "" }, // empty string is trimmed/cleared
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(new ValidationError("Data tidak valid"));
    });
  });

  describe("Travel Allowance Rate Updates", () => {
    it("throws UnprocessableEntityError when location change has no rate mapping", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.mockRates = []; // Empty rates

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { origin_location_id: "loc-changed" },
          actorId: "actor-1",
          actorRole: "fieldman_1",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new UnprocessableEntityError(
          "TRAVEL_ALLOWANCE_MAPPING_MISSING",
          "Tarif uang jalan tidak ditemukan untuk rute ini",
        ),
      );
    });

    it("recalculates travel allowance amount and invalidates old voucher to create a new one on location change", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.mockRates = [
        {
          originLocationId: "loc-changed",
          destinationLocationId: "loc-2",
          amount: "600000.00",
          isActive: true,
        },
      ];

      await updateService({
        workOrderId: "wo-uuid",
        payload: { origin_location_id: "loc-changed" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("600000.00");
      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
      expect(mockState.insertVoucherCalled?.amount).toBe("600000.00");
      expect(mockState.insertVoucherCalled?.driverId).toBe("drv-1");
    });

    it("invalidates voucher if travel allowance is toggled off", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { has_travel_allowance: false },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("0.00");
      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
    });

    it("rejects toggling has_travel_allowance if primary voucher is already redeemed", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        primaryVoucher: {
          id: "voucher-1",
          status: "redeemed" as const,
          reprintCount: 0,
          qrToken: "voucher-1-token",
          issuedAt: new Date(),
          redeemedAt: new Date(),
        },
      };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { has_travel_allowance: false },
          actorId: "actor-1",
          actorRole: "super_admin",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError(
          "FORBIDDEN",
          "Uang jalan dimuka tidak dapat diubah karena sudah dicairkan",
          403,
        ),
      );
    });

    it("rejects travel_allowance_amount change when primary voucher is redeemed", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        primaryVoucher: {
          id: "voucher-1",
          status: "redeemed" as const,
          reprintCount: 0,
          qrToken: "voucher-1-token",
          issuedAt: new Date(),
          redeemedAt: new Date(),
        },
      };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { travel_allowance_amount: 600000 },
          actorId: "actor-1",
          actorRole: "super_admin",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError(
          "FORBIDDEN",
          "Uang jalan dimuka tidak dapat diubah karena sudah dicairkan",
          403,
        ),
      );
    });

    it("resolves the (possibly new) vehicle's category and filters the rate lookup by it on location change", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.mockVehicleCategoryId = "category-1";
      mockState.mockRates = [
        {
          originLocationId: "loc-changed",
          destinationLocationId: "loc-2",
          vehicleCategoryId: "category-1",
          amount: "600000.00",
          isActive: true,
        },
      ];

      await updateService({
        workOrderId: "wo-uuid",
        payload: { origin_location_id: "loc-changed" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("600000.00");
      expect(mockState.lastRateQueryCategoryId).toBe("category-1");
    });

    it("falls back to a route-only rate lookup when the vehicle has no resolvable category", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.mockVehicleCategoryId = null;
      mockState.mockRates = [
        {
          originLocationId: "loc-changed",
          destinationLocationId: "loc-2",
          amount: "600000.00",
          isActive: true,
        },
      ];

      await updateService({
        workOrderId: "wo-uuid",
        payload: { origin_location_id: "loc-changed" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("600000.00");
      expect(mockState.lastRateQueryCategoryId).toBeUndefined();
    });

    it("does NOT recalculate travel allowance rate for fieldman_2 even if location changes", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER, status: "ready_to_process" };
      mockState.mockRates = [
        {
          originLocationId: "loc-changed",
          destinationLocationId: "loc-2",
          amount: "600000.00",
          isActive: true,
        },
      ];

      await updateService({
        workOrderId: "wo-uuid",
        payload: { origin_location_id: "loc-changed" },
        actorId: "actor-1",
        actorRole: "fieldman_2",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("500000.00");
    });

    it("recalculates travel allowance amount when only vehicle_id changes (different category)", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.mockVehicleCategoryId = "category-pribadi";
      mockState.mockRates = [
        {
          originLocationId: "loc-1",
          destinationLocationId: "loc-2",
          vehicleCategoryId: "category-pribadi",
          amount: "655000.00",
          isActive: true,
        },
      ];

      await updateService({
        workOrderId: "wo-uuid",
        payload: { vehicle_id: "veh-pribadi" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("655000.00");
      expect(mockState.lastRateQueryCategoryId).toBe("category-pribadi");
      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
      expect(mockState.insertVoucherCalled?.amount).toBe("655000.00");
    });

    it("allows Super Admin to edit travel_allowance_amount directly", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { travel_allowance_amount: 450000 },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.updateFieldsCalled?.travelAllowanceAmount).toBe("450000.00");
      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
      expect(mockState.insertVoucherCalled?.amount).toBe("450000.00");
    });

    it("rejects Super Admin trying to edit travel_allowance_amount on done status", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "done",
        primaryVoucher: {
          id: "voucher-1",
          status: "redeemed" as const,
          reprintCount: 0,
          qrToken: "voucher-1-token",
          issuedAt: new Date(),
          redeemedAt: new Date(),
        },
      };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: { travel_allowance_amount: 450000 },
          actorId: "actor-1",
          actorRole: "super_admin",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    const disallowedAllowancePayload = {
      order_date: undefined,
      additional_travel_allowance_amount: 200000,
    };

    it("rejects editing additional_travel_allowance_amount across all roles and statuses at service layer", async () => {
      const roles: ("fieldman_1" | "fieldman_2" | "super_admin")[] = [
        "fieldman_1",
        "fieldman_2",
        "super_admin",
      ];
      const statuses: ("ongoing" | "ready_to_process" | "done")[] = [
        "ongoing",
        "ready_to_process",
        "done",
      ];

      for (const role of roles) {
        for (const status of statuses) {
          mockState.mockWorkOrder = {
            ...BASE_WORK_ORDER,
            status,
          };

          await expect(
            updateService({
              workOrderId: "wo-uuid",
              payload: disallowedAllowancePayload,
              actorId: "actor-1",
              actorRole: role,
              ipAddress: "127.0.0.1",
            }),
          ).rejects.toThrow(
            new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
          );
        }
      }
    });

    it("rejects Super Admin trying to edit additional_travel_allowance_amount on done status", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "done",
        primaryVoucher: {
          id: "voucher-1",
          status: "redeemed" as const,
          reprintCount: 0,
          qrToken: "voucher-1-token",
          issuedAt: new Date(),
          redeemedAt: new Date(),
        },
      };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: disallowedAllowancePayload,
          actorId: "actor-1",
          actorRole: "super_admin",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("rejects Super Admin trying to edit additional_travel_allowance_amount on done status even if primary voucher is NOT redeemed", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "done",
        primaryVoucher: {
          id: "voucher-1",
          status: "active" as const,
          reprintCount: 0,
          qrToken: "voucher-1-token",
          issuedAt: new Date(),
          redeemedAt: null,
        },
      };

      await expect(
        updateService({
          workOrderId: "wo-uuid",
          payload: disallowedAllowancePayload,
          actorId: "actor-1",
          actorRole: "super_admin",
          ipAddress: "127.0.0.1",
        }),
      ).rejects.toThrow(
        new DomainError("FORBIDDEN", "Anda tidak memiliki akses untuk tindakan ini", 403),
      );
    });

    it("regenerates voucher if driver changes on SPK edit", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { driver_id: "drv-new-uuid" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
      expect(mockState.insertVoucherCalled?.amount).toBe("500000.00");
    });

    it("regenerates voucher if driver changes on ongoing status SPK edit", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "ongoing",
      };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { driver_id: "drv-new-uuid" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
      expect(mockState.insertVoucherCalled?.amount).toBe("500000.00");
      expect(mockRedisDel).not.toHaveBeenCalled();
    });

    it("invalidates voucher if has_travel_allowance is set to false on ongoing status SPK edit", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "ongoing",
      };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { has_travel_allowance: false },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.invalidateVoucherCalled).toBe("voucher-1");
      expect(mockRedisDel).not.toHaveBeenCalled();
    });

    it("does NOT regenerate voucher if driver changes on done status SPK edit", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "done",
      };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { driver_id: "drv-new-uuid" },
        actorId: "actor-1",
        actorRole: "super_admin",
        ipAddress: "127.0.0.1",
      });

      expect(mockState.invalidateVoucherCalled).toBeNull();
      expect(mockState.insertVoucherCalled).toBeNull();
      expect(mockRedisDel).not.toHaveBeenCalled();
    });

    it("allows Fieldman 2 to edit volume in done status", async () => {
      mockState.mockWorkOrder = {
        ...BASE_WORK_ORDER,
        status: "done",
        volume: {
          volumeUnit: "ton",
          densityTons: "1.400",
          densityM3: "1.000",
          loadingVolumeTons: "35.000",
          unloadingVolumeTons: "38.000",
          loadingVolumeM3: "25.000",
          unloadingVolumeM3: "27.143",
          volumeDifferenceTons: "3.000",
          volumeDifferenceM3: "2.143",
        },
      };

      const result = await updateService({
        workOrderId: "wo-uuid",
        payload: {
          volume: {
            volume_unit: "ton",
            density_tons: 1.5,
            density_m3: 1,
            loading_volume_tons: 45,
            unloading_volume_tons: 48,
          },
        },
        actorId: "actor-2",
        actorRole: "fieldman_2",
        ipAddress: "127.0.0.1",
      });

      expect(result.id).toBe("wo-uuid");
      expect(mockAuditLog).toHaveBeenCalled();
    });
  });

  describe("Audit trail logging", () => {
    it("writes audit logs representing before and after states of changed fields", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };
      mockState.forceDeliveryNoteExists = false;
      mockState.forceDeliveryOrderExists = false;

      await updateService({
        workOrderId: "wo-uuid",
        payload: { delivery_note_number: "2600099" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "192.168.1.5",
      });

      expect(mockAuditLog).toHaveBeenCalled();
      const calls = mockAuditLog.mock.calls;
      expect(calls.length).toBe(1);
      const call = calls[0];
      if (!call) {
        throw new Error("Audit log was not called");
      }
      const auditPayload = call[1] as Record<string, unknown>;
      expect(auditPayload.userId).toBe("actor-1");
      expect(auditPayload.module).toBe("work_orders");
      expect(auditPayload.entityType).toBe("work_order");
      expect(auditPayload.entityId).toBe("wo-uuid");
      expect(auditPayload.action).toBe("update");
      expect(auditPayload.beforeState).toEqual({ delivery_note_number: "2600018" });
      expect(auditPayload.afterState).toEqual({ delivery_note_number: "2600099" });
      expect(auditPayload.ipAddress).toBe("192.168.1.5");
    });

    it("logs regenerate_voucher audit log inside transaction when active voucher is rotated on edit", async () => {
      mockState.mockWorkOrder = { ...BASE_WORK_ORDER };

      await updateService({
        workOrderId: "wo-uuid",
        payload: { driver_id: "drv-new-uuid" },
        actorId: "actor-1",
        actorRole: "fieldman_1",
        ipAddress: "192.168.1.5",
      });

      // There should be 2 audit log calls:
      // 1. work_order update
      // 2. regenerate_voucher update
      expect(mockAuditLog).toHaveBeenCalled();
      const calls = mockAuditLog.mock.calls;
      expect(calls.length).toBe(2);

      const voucherRegenCall = calls.find((call) => {
        const payload = call?.[1] as Record<string, unknown>;
        return payload?.action === "regenerate_voucher";
      });

      expect(voucherRegenCall).toBeDefined();
      const auditPayload = voucherRegenCall?.[1] as Record<string, unknown>;
      expect(auditPayload.userId).toBe("actor-1");
      expect(auditPayload.module).toBe("documents");
      expect(auditPayload.entityType).toBe("voucher");
      expect(auditPayload.beforeState).toEqual({
        id: "voucher-1",
        status: "active",
        qr_token: "voucher-1-token",
      });
      expect(auditPayload.afterState).toEqual({
        id: expect.any(String),
        status: "active",
        qr_token: "mocked-qr-token",
      });
      expect(auditPayload.ipAddress).toBe("192.168.1.5");
    });
  });
});
