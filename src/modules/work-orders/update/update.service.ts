import { db } from "@/db/client";
import { redis } from "@/lib/redis";
import { logger } from "@/lib/logger";
import { NotFoundError, UnprocessableEntityError, DomainError } from "@/lib/errors";
import {
  findActiveTravelAllowanceRate,
  findVehicleCategoryById,
} from "@/modules/master-data/master-data.repository";
import { auditService } from "@/modules/audit/audit.service";
import { signQrToken } from "@/lib/qr";
import { findWorkOrderDetailById, updateWorkOrderFields } from "../work-orders.repository";
import { insertVoucher, invalidateVoucher } from "../work-orders-repository-impl/voucher.queries";
import { handleAdditionalAllowanceUpdate } from "./update-allowance-helper";
import { handleVolumeUpdate } from "./update-volume-helper";
import { checkDisallowedFields, validateBusinessRules } from "./update.validation";
import type { UpdateWorkOrderRequest } from "./update.schema";
import { EDITABLE_FIELDS } from "./update.matrix";

export type UpdateWorkOrderServiceInput = {
  workOrderId: string;
  payload: UpdateWorkOrderRequest;
  actorId: string;
  actorRole: "fieldman_1" | "fieldman_2" | "super_admin";
  ipAddress: string | null;
};

export async function updateService(
  input: UpdateWorkOrderServiceInput,
): Promise<{ id: string; updatedAt: Date }> {
  const { workOrderId, actorId, actorRole, ipAddress } = input;
  const payload = { ...input.payload };
  const now = new Date();

  const currentWo = await findWorkOrderDetailById(workOrderId);
  if (!currentWo) throw new NotFoundError("SPK tidak ditemukan");

  if (actorRole === "fieldman_1") delete payload.travel_allowance_amount;

  checkDisallowedFields(payload, currentWo.status, actorRole, EDITABLE_FIELDS);

  const primaryVoucher = currentWo.primaryVoucher;
  if (
    primaryVoucher?.status === "redeemed" &&
    currentWo.status !== "done" &&
    (payload.has_travel_allowance !== undefined || payload.travel_allowance_amount !== undefined)
  ) {
    throw new DomainError(
      "FORBIDDEN",
      "Uang jalan dimuka tidak dapat diubah karena sudah dicairkan",
      403,
    );
  }

  const newHasTravelAllowance = payload.has_travel_allowance ?? currentWo.hasTravelAllowance;
  let newAmount =
    payload.travel_allowance_amount !== undefined
      ? payload.travel_allowance_amount
      : Number(currentWo.travelAllowanceAmount);

  // fieldman_2 cannot change has_travel_allowance (not in editable fields for ready_to_process),
  // so skip recalculation and preserve the approved amount.
  if (actorRole !== "fieldman_2") {
    if (newHasTravelAllowance) {
      const originId = payload.origin_location_id ?? currentWo.originLocation.id;
      const destId = payload.destination_location_id ?? currentWo.destinationLocation.id;
      const locChanged =
        (payload.origin_location_id !== undefined &&
          payload.origin_location_id !== currentWo.originLocation.id) ||
        (payload.destination_location_id !== undefined &&
          payload.destination_location_id !== currentWo.destinationLocation.id);
      const vehicleChanged =
        payload.vehicle_id !== undefined && payload.vehicle_id !== currentWo.vehicle.id;
      const toggledToTrue = payload.has_travel_allowance === true && !currentWo.hasTravelAllowance;

      if (
        (locChanged || vehicleChanged || toggledToTrue) &&
        payload.travel_allowance_amount === undefined
      ) {
        const vehicleId = payload.vehicle_id ?? currentWo.vehicle.id;
        const categoryId = await findVehicleCategoryById(vehicleId);
        const rate = await findActiveTravelAllowanceRate(originId, destId, categoryId ?? undefined);
        if (!rate) {
          throw new UnprocessableEntityError(
            "TRAVEL_ALLOWANCE_MAPPING_MISSING",
            "Tarif uang jalan tidak ditemukan untuk rute ini",
          );
        }
        newAmount = Number(rate.amount);
      }
    } else {
      newAmount = 0;
    }
  }

  let shouldInvalidatePrintCache = false;

  const result = await db.transaction(async (tx) => {
    let normalizedDo = currentWo.deliveryOrderNumber;
    if (payload.delivery_order_number !== undefined) {
      normalizedDo = payload.delivery_order_number
        ? payload.delivery_order_number.trim() || null
        : null;
    }

    let finalMaterialId = currentWo.material?.id ?? null;
    if (payload.material_id !== undefined) {
      finalMaterialId = payload.material_id ? payload.material_id.trim() || null : null;
    }

    await validateBusinessRules(workOrderId, payload, currentWo, normalizedDo, finalMaterialId, tx);

    if (currentWo.status !== "done" && primaryVoucher && primaryVoucher.status === "active") {
      if (!newHasTravelAllowance) {
        await invalidateVoucher(primaryVoucher.id, tx);
        shouldInvalidatePrintCache = true;
      } else {
        const printedFieldsChanged =
          (payload.driver_id !== undefined && payload.driver_id !== currentWo.driver.id) ||
          (payload.vehicle_id !== undefined && payload.vehicle_id !== currentWo.vehicle.id) ||
          (payload.destination_location_id !== undefined &&
            payload.destination_location_id !== currentWo.destinationLocation.id) ||
          (payload.origin_location_id !== undefined &&
            payload.origin_location_id !== currentWo.originLocation.id) ||
          newAmount !== Number(currentWo.travelAllowanceAmount);

        if (printedFieldsChanged) {
          await invalidateVoucher(primaryVoucher.id, tx);
          const voucherId = crypto.randomUUID();
          const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
          const nonce = Buffer.from(nonceBytes).toString("base64url");
          const qrToken = await signQrToken({ voucherId, nonce });

          await insertVoucher(
            {
              id: voucherId,
              workOrderId,
              type: "primary",
              amount: newAmount.toFixed(2),
              qrToken,
              status: "active",
              reprintCount: 0,
              issuedBy: actorId,
              issuedAt: now,
            },
            tx,
          );

          shouldInvalidatePrintCache = true;

          await auditService.log(tx, {
            userId: actorId,
            module: "documents",
            entityType: "voucher",
            entityId: voucherId,
            action: "regenerate_voucher",
            beforeState: {
              id: primaryVoucher.id,
              status: "active",
              qr_token: primaryVoucher.qrToken,
            },
            afterState: { id: voucherId, status: "active", qr_token: qrToken },
            ipAddress,
          });
        }
      }
    } else if (
      currentWo.status !== "done" &&
      !currentWo.primaryVoucher &&
      newHasTravelAllowance &&
      newAmount > 0
    ) {
      const voucherId = crypto.randomUUID();
      const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
      const nonce = Buffer.from(nonceBytes).toString("base64url");
      const qrToken = await signQrToken({ voucherId, nonce });

      await insertVoucher(
        {
          id: voucherId,
          workOrderId,
          type: "primary",
          amount: newAmount.toFixed(2),
          qrToken,
          status: "active",
          reprintCount: 0,
          issuedBy: actorId,
          issuedAt: now,
        },
        tx,
      );
    }

    const beforeState: Record<string, unknown> = {};
    const afterState: Record<string, unknown> = {};

    if (payload.additional_travel_allowance_amount !== undefined) {
      await handleAdditionalAllowanceUpdate(
        workOrderId,
        payload.additional_travel_allowance_amount,
        currentWo,
        beforeState,
        afterState,
        actorId,
        ipAddress,
        now,
        tx,
      );
    }

    const checkLog = (field: string, cur: unknown, inc: unknown) => {
      if (inc !== undefined && inc !== cur) {
        beforeState[field] = cur;
        afterState[field] = inc;
      }
    };

    const fieldsToLog: [string, unknown, unknown][] = [
      ["order_date", currentWo.orderDate, payload.order_date],
      ["order_type", currentWo.orderType, payload.order_type],
      ["customer_id", currentWo.customer.id, payload.customer_id],
      ["material_id", currentWo.material?.id ?? null, finalMaterialId],
      ["origin_location_id", currentWo.originLocation.id, payload.origin_location_id],
      [
        "destination_location_id",
        currentWo.destinationLocation.id,
        payload.destination_location_id,
      ],
      ["vehicle_type", currentWo.vehicleType, payload.vehicle_type],
      ["vehicle_id", currentWo.vehicle.id, payload.vehicle_id],
      ["driver_id", currentWo.driver.id, payload.driver_id],
      ["delivery_note_number", currentWo.deliveryNoteNumber, payload.delivery_note_number],
      ["delivery_order_number", currentWo.deliveryOrderNumber, normalizedDo],
      ["has_travel_allowance", currentWo.hasTravelAllowance, payload.has_travel_allowance],
    ];
    for (const [f, c, i] of fieldsToLog) checkLog(f, c, i);

    if (newAmount !== Number(currentWo.travelAllowanceAmount)) {
      beforeState.travel_allowance_amount = currentWo.travelAllowanceAmount;
      afterState.travel_allowance_amount = newAmount.toFixed(2);
    }

    if (payload.volume !== undefined) {
      await handleVolumeUpdate(
        workOrderId,
        payload.volume,
        currentWo.volume,
        beforeState,
        afterState,
        now,
        tx,
      );
    }

    if (Object.keys(afterState).length > 0) {
      await auditService.log(tx, {
        userId: actorId,
        module: "work_orders",
        entityType: "work_order",
        entityId: workOrderId,
        action: "update",
        beforeState,
        afterState,
        ipAddress,
      });

      const dbFields: Record<string, unknown> = {
        updatedBy: actorId,
        updatedAt: now,
        hasTravelAllowance: newHasTravelAllowance,
        travelAllowanceAmount: newAmount.toFixed(2),
      };

      const mappings: Record<string, string> = {
        order_date: "orderDate",
        order_type: "orderType",
        customer_id: "customerId",
        origin_location_id: "originLocationId",
        destination_location_id: "destinationLocationId",
        vehicle_type: "vehicleType",
        vehicle_id: "vehicleId",
        driver_id: "driverId",
        delivery_note_number: "deliveryNoteNumber",
      };
      for (const [k, v] of Object.entries(mappings)) {
        const val = (payload as Record<string, unknown>)[k];
        if (val !== undefined) dbFields[v] = val;
      }
      if (payload.material_id !== undefined) dbFields.materialId = finalMaterialId;
      if (payload.delivery_order_number !== undefined) dbFields.deliveryOrderNumber = normalizedDo;

      await updateWorkOrderFields(workOrderId, dbFields, tx);
    }

    return { id: workOrderId, updatedAt: now };
  });

  if (shouldInvalidatePrintCache) {
    try {
      await redis.del(`work-order:printed:${workOrderId}`);
    } catch (err) {
      logger.warn({ err }, "failed to invalidate work-order print cache");
    }
  }

  return result;
}
