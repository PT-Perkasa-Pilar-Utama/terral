import { db } from "@/db/client";
import {
  ConflictError,
  NotFoundError,
  UnprocessableEntityError,
  ValidationError,
  DomainError,
} from "@/lib/errors";
import { findActiveTravelAllowanceRate } from "@/modules/master-data/master-data.repository";
import { auditService } from "@/modules/audit/audit.service";
import { signQrToken } from "@/lib/qr";
import {
  findWorkOrderDetailById,
  checkDeliveryNoteNumberExists,
  checkDeliveryOrderNumberExists,
  updateWorkOrderFields,
} from "../work-orders.repository";
import {
  insertVoucher,
  updateVoucherAmount,
  invalidateVoucher,
} from "../work-orders-repository-impl/voucher.queries";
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
  const { workOrderId, payload, actorId, actorRole, ipAddress } = input;
  const now = new Date();

  const currentWo = await findWorkOrderDetailById(workOrderId);
  if (!currentWo) throw new NotFoundError("SPK tidak ditemukan");

  const disallowedFields: string[] = [];
  for (const key of Object.keys(payload) as Array<keyof UpdateWorkOrderRequest>) {
    if (payload[key] !== undefined && !EDITABLE_FIELDS[currentWo.status][actorRole].has(key)) {
      disallowedFields.push(key);
    }
  }

  if (disallowedFields.length > 0) {
    throw new DomainError(
      "FORBIDDEN",
      "Anda tidak memiliki akses untuk tindakan ini",
      403,
      disallowedFields.map((f) => ({
        field: f,
        message: `Role ${actorRole} status ${currentWo.status} tidak diizinkan mengedit field ini`,
      })),
    );
  }

  const primaryVoucher = currentWo.primaryVoucher;
  if (primaryVoucher?.status === "redeemed" && payload.has_travel_allowance !== undefined) {
    throw new DomainError(
      "FORBIDDEN",
      "Uang jalan dimuka tidak dapat diubah karena sudah dicairkan",
      403,
    );
  }

  const newHasTravelAllowance = payload.has_travel_allowance ?? currentWo.hasTravelAllowance;
  let newAmount = Number(currentWo.travelAllowanceAmount);
  if (newHasTravelAllowance) {
    const originId = payload.origin_location_id ?? currentWo.originLocation.id;
    const destId = payload.destination_location_id ?? currentWo.destinationLocation.id;
    const locChanged =
      (payload.origin_location_id !== undefined &&
        payload.origin_location_id !== currentWo.originLocation.id) ||
      (payload.destination_location_id !== undefined &&
        payload.destination_location_id !== currentWo.destinationLocation.id);
    const toggledToTrue = payload.has_travel_allowance === true && !currentWo.hasTravelAllowance;

    if (locChanged || toggledToTrue) {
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

  return await db.transaction(async (tx) => {
    if (payload.delivery_note_number !== undefined) {
      const noteExists = await checkDeliveryNoteNumberExists(
        payload.delivery_note_number,
        workOrderId,
        tx,
      );
      if (noteExists) {
        throw new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai");
      }
    }

    let normalizedDo = currentWo.deliveryOrderNumber;
    if (payload.delivery_order_number !== undefined) {
      normalizedDo = payload.delivery_order_number
        ? payload.delivery_order_number.trim() || null
        : null;
    }

    if (payload.delivery_order_number !== undefined && normalizedDo !== null) {
      const orderExists = await checkDeliveryOrderNumberExists(normalizedDo, workOrderId, tx);
      if (orderExists) {
        throw new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai");
      }
    }

    if (payload.delivery_note_number !== undefined && payload.delivery_order_number !== undefined) {
      const noteExists = await checkDeliveryNoteNumberExists(
        payload.delivery_note_number,
        workOrderId,
        tx,
      );
      const orderExists = normalizedDo
        ? await checkDeliveryOrderNumberExists(normalizedDo, workOrderId, tx)
        : false;
      if (noteExists && orderExists) {
        throw new ConflictError("DUPLICATE_ENTRY", "No. Surat Jalan dan No. DO sudah terpakai");
      }
    }

    const finalOrderType = payload.order_type ?? currentWo.orderType;
    let finalMaterialId = currentWo.material?.id ?? null;
    if (payload.material_id !== undefined) {
      finalMaterialId = payload.material_id ? payload.material_id.trim() || null : null;
    }

    if (finalOrderType === "trucking_material") {
      const finalDoNumber =
        payload.delivery_order_number !== undefined ? normalizedDo : currentWo.deliveryOrderNumber;
      const validationDetails = [];
      if (!finalMaterialId || finalMaterialId.trim() === "") {
        validationDetails.push({
          field: "material_id",
          message: "Material harus diisi untuk jenis order Trucking & Material",
        });
      }
      if (!finalDoNumber || finalDoNumber.trim() === "") {
        validationDetails.push({
          field: "delivery_order_number",
          message: "No. DO harus diisi untuk jenis order Trucking & Material",
        });
      }
      if (validationDetails.length > 0) {
        throw new ValidationError("Data tidak valid", validationDetails);
      }
    }

    if (primaryVoucher && primaryVoucher.status === "active") {
      if (!newHasTravelAllowance) {
        await invalidateVoucher(primaryVoucher.id, tx);
      } else if (newAmount !== Number(currentWo.travelAllowanceAmount)) {
        await updateVoucherAmount(primaryVoucher.id, newAmount.toFixed(2), tx);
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
