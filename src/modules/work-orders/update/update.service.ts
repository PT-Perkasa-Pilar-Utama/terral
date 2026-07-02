import { db } from "@/db/client";
import { NotFoundError, UnprocessableEntityError, DomainError } from "@/lib/errors";
import { findActiveTravelAllowanceRate } from "@/modules/master-data/master-data.repository";
import { auditService } from "@/modules/audit/audit.service";
import { signQrToken } from "@/lib/qr";
import {
  findWorkOrderDetailById,
  updateWorkOrderFields,
  updateWorkOrderVolume,
} from "../work-orders.repository";
import { insertVoucher, invalidateVoucher } from "../work-orders-repository-impl/voucher.queries";
import { calculateVolumeConversion } from "../process/volume-conversion";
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

export type UpdateWorkOrderServiceOutput = {
  id: string;
  updatedAt: Date;
};

export async function updateService(
  input: UpdateWorkOrderServiceInput,
): Promise<UpdateWorkOrderServiceOutput> {
  const { workOrderId, actorId, actorRole, ipAddress } = input;
  let { payload } = input;
  const now = new Date();

  const currentWo = await findWorkOrderDetailById(workOrderId);
  if (!currentWo) throw new NotFoundError("SPK tidak ditemukan");

  if (actorRole === "fieldman_1") {
    const { travel_allowance_amount: _omit, ...rest } = payload;
    payload = rest;
  }

  checkDisallowedFields(payload, currentWo.status, actorRole, EDITABLE_FIELDS);

  const primaryVoucher = currentWo.primaryVoucher;
  if (
    primaryVoucher?.status === "redeemed" &&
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
      const toggledToTrue = payload.has_travel_allowance === true && !currentWo.hasTravelAllowance;

      if ((locChanged || toggledToTrue) && payload.travel_allowance_amount === undefined) {
        const rate = await findActiveTravelAllowanceRate(originId, destId);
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

  return await db.transaction(async (tx) => {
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

    if (primaryVoucher && primaryVoucher.status === "active") {
      if (!newHasTravelAllowance) {
        await invalidateVoucher(primaryVoucher.id, tx);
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
    } else if (newHasTravelAllowance && newAmount > 0) {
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
    const checkLog = (field: string, cur: unknown, inc: unknown) => {
      if (inc !== undefined && inc !== cur) {
        beforeState[field] = cur;
        afterState[field] = inc;
      }
    };

    checkLog("order_date", currentWo.orderDate, payload.order_date);
    checkLog("order_type", currentWo.orderType, payload.order_type);
    checkLog("customer_id", currentWo.customer.id, payload.customer_id);
    checkLog("material_id", currentWo.material?.id ?? null, finalMaterialId);
    checkLog("origin_location_id", currentWo.originLocation.id, payload.origin_location_id);
    checkLog(
      "destination_location_id",
      currentWo.destinationLocation.id,
      payload.destination_location_id,
    );
    checkLog("vehicle_type", currentWo.vehicleType, payload.vehicle_type);
    checkLog("vehicle_id", currentWo.vehicle.id, payload.vehicle_id);
    checkLog("driver_id", currentWo.driver.id, payload.driver_id);
    checkLog("delivery_note_number", currentWo.deliveryNoteNumber, payload.delivery_note_number);
    checkLog("delivery_order_number", currentWo.deliveryOrderNumber, normalizedDo);
    checkLog("has_travel_allowance", currentWo.hasTravelAllowance, payload.has_travel_allowance);

    if (newAmount !== Number(currentWo.travelAllowanceAmount)) {
      beforeState.travel_allowance_amount = currentWo.travelAllowanceAmount;
      afterState.travel_allowance_amount = newAmount.toFixed(2);
    }

    if (payload.volume !== undefined) {
      const curVol = currentWo.volume;
      const newVol = payload.volume;
      if (
        !curVol ||
        curVol.completionDate !== newVol.completion_date ||
        curVol.volumeUnit !== newVol.volume_unit ||
        Number(curVol.densityTons) !== newVol.density_tons ||
        Number(curVol.densityM3) !== newVol.density_m3 ||
        Number(curVol.loadingVolumeTons) !== newVol.loading_volume_tons ||
        Number(curVol.unloadingVolumeTons) !== newVol.unloading_volume_tons
      ) {
        beforeState.volume = curVol
          ? {
              completion_date: curVol.completionDate,
              volume_unit: curVol.volumeUnit,
              density_tons: Number(curVol.densityTons),
              density_m3: Number(curVol.densityM3),
              loading_volume_tons: Number(curVol.loadingVolumeTons),
              unloading_volume_tons: Number(curVol.unloadingVolumeTons),
            }
          : null;
        afterState.volume = newVol;

        const conversions = calculateVolumeConversion(
          newVol.loading_volume_tons,
          newVol.unloading_volume_tons,
          newVol.density_tons,
          newVol.density_m3,
        );

        await updateWorkOrderVolume(
          workOrderId,
          {
            completionDate: newVol.completion_date,
            volumeUnit: newVol.volume_unit,
            densityTons: newVol.density_tons.toString(),
            densityM3: newVol.density_m3.toString(),
            loadingVolumeTons: newVol.loading_volume_tons.toString(),
            unloadingVolumeTons: newVol.unloading_volume_tons.toString(),
            loadingVolumeM3: conversions.loadingVolumeM3.toString(),
            unloadingVolumeM3: conversions.unloadingVolumeM3.toString(),
            volumeDifferenceTons: conversions.volumeDifferenceTons.toString(),
            volumeDifferenceM3: conversions.volumeDifferenceM3.toString(),
            updatedAt: now,
          },
          tx,
        );
      }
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

      if (payload.order_date !== undefined) dbFields.orderDate = payload.order_date;
      if (payload.order_type !== undefined) dbFields.orderType = payload.order_type;
      if (payload.customer_id !== undefined) dbFields.customerId = payload.customer_id;
      if (payload.material_id !== undefined) dbFields.materialId = finalMaterialId;
      if (payload.origin_location_id !== undefined)
        dbFields.originLocationId = payload.origin_location_id;
      if (payload.destination_location_id !== undefined)
        dbFields.destinationLocationId = payload.destination_location_id;
      if (payload.vehicle_type !== undefined) dbFields.vehicleType = payload.vehicle_type;
      if (payload.vehicle_id !== undefined) dbFields.vehicleId = payload.vehicle_id;
      if (payload.driver_id !== undefined) dbFields.driverId = payload.driver_id;
      if (payload.delivery_note_number !== undefined)
        dbFields.deliveryNoteNumber = payload.delivery_note_number;
      if (payload.delivery_order_number !== undefined) dbFields.deliveryOrderNumber = normalizedDo;

      await updateWorkOrderFields(workOrderId, dbFields, tx);
    }

    return { id: workOrderId, updatedAt: now };
  });
}
