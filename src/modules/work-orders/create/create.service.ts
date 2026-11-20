import { db } from "@/db/client";
import { ConflictError, UnprocessableEntityError } from "@/lib/errors";
import { allocateWorkOrderNumber } from "@/lib/work-order-number";
import { redis } from "@/lib/redis";
import { signQrToken } from "@/lib/qr";
import {
  findActiveTravelAllowanceRate,
  findVehicleCategoryById,
} from "@/modules/master-data/master-data.repository";
import { auditService } from "@/modules/audit/audit.service";
import {
  checkDeliveryNoteNumberExists,
  checkDeliveryOrderNumberExists,
  insertWorkOrder,
  insertVoucher,
} from "../work-orders.repository";
import type { CreateWorkOrderRequest } from "./create.schema";

export type CreateWorkOrderServiceInput = {
  payload: CreateWorkOrderRequest;
  actorId: string;
  ipAddress: string | null;
};

export type CreateWorkOrderServiceOutput = {
  id: string;
  workOrderNumber: string;
  displayNumber: string | null;
  status: "ongoing" | "ready_to_process" | "done";
  orderDate: string;
  orderType: "trucking_material" | "trucking_only";
  travelAllowanceAmount: number;
  primaryVoucherId: string | null;
  createdAt: Date;
};

/**
 * Service to handle creation of a new work order.
 * Enforces business uniqueness, rates lookup, daily counters, voucher signing, and auditing.
 */
export async function createWorkOrderService(
  input: CreateWorkOrderServiceInput,
): Promise<CreateWorkOrderServiceOutput> {
  const { payload } = input;

  // 1. Validate uniqueness of delivery_note_number and delivery_order_number
  const noteExists = await checkDeliveryNoteNumberExists(payload.delivery_note_number);
  const normalizedDoNumber =
    payload.delivery_order_number && payload.delivery_order_number.trim() !== ""
      ? payload.delivery_order_number
      : null;

  const orderExists = normalizedDoNumber
    ? await checkDeliveryOrderNumberExists(normalizedDoNumber)
    : false;

  if (noteExists && orderExists) {
    throw new ConflictError("DUPLICATE_ENTRY", "No. Surat Jalan dan No. DO sudah terpakai");
  }
  if (noteExists) {
    throw new ConflictError("DUPLICATE_DELIVERY_NOTE_NUMBER", "No. Surat Jalan sudah terpakai");
  }
  if (orderExists) {
    throw new ConflictError("DUPLICATE_DELIVERY_ORDER_NUMBER", "No. DO sudah terpakai");
  }

  // 2. Look up travel allowance rate if requested
  let allowanceAmount = 0;
  if (payload.has_travel_allowance) {
    const categoryId = await findVehicleCategoryById(payload.vehicle_id);
    const rate = await findActiveTravelAllowanceRate(
      payload.origin_location_id,
      payload.destination_location_id,
      categoryId ?? undefined,
    );
    if (!rate) {
      throw new UnprocessableEntityError(
        "TRAVEL_ALLOWANCE_MAPPING_MISSING",
        "Tarif uang jalan tidak ditemukan untuk rute ini",
      );
    }
    allowanceAmount = Number(rate.amount);
  }

  // 3. Allocate daily-reset work order number YYMMDD-XXXX
  const workOrderNumber = await allocateWorkOrderNumber(db, redis);

  // 4. Perform atomic database transaction
  return await db.transaction(async (tx) => {
    const now = new Date();

    // 4a. Insert the work order row
    const workOrderRow = await insertWorkOrder(
      {
        workOrderNumber,
        displayNumber: null,
        orderDate: payload.order_date,
        orderType: payload.order_type,
        customerId: payload.customer_id,
        materialId:
          payload.material_id && payload.material_id.trim() !== "" ? payload.material_id : null,
        originLocationId: payload.origin_location_id,
        destinationLocationId: payload.destination_location_id,
        vehicleType: payload.vehicle_type,
        vehicleId: payload.vehicle_id,
        driverId: payload.driver_id,
        deliveryNoteNumber: payload.delivery_note_number,
        deliveryOrderNumber:
          payload.delivery_order_number && payload.delivery_order_number.trim() !== ""
            ? payload.delivery_order_number
            : null,
        hasTravelAllowance: payload.has_travel_allowance,
        travelAllowanceAmount: allowanceAmount.toFixed(2),
        status: "ongoing",
        createdBy: input.actorId,
        updatedBy: input.actorId,
        createdAt: now,
        updatedAt: now,
        orderDateSetAt: now,
      },
      tx,
    );

    const workOrderId = workOrderRow.id ?? "";
    let primaryVoucherId: string | null = null;

    // 4b. Issue primary voucher if allowance amount is greater than 0
    if (allowanceAmount > 0) {
      primaryVoucherId = crypto.randomUUID();
      const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
      const nonce = Buffer.from(nonceBytes).toString("base64url");
      const qrToken = await signQrToken({ voucherId: primaryVoucherId, nonce });

      await insertVoucher(
        {
          id: primaryVoucherId,
          workOrderId,
          type: "primary",
          amount: allowanceAmount.toFixed(2),
          qrToken,
          status: "active",
          reprintCount: 0,
          driverId: payload.driver_id,
          issuedBy: input.actorId,
          issuedAt: now,
        },
        tx,
      );
    }

    // 4c. Log audit trail inside the same transaction
    await auditService.log(tx, {
      userId: input.actorId,
      module: "work_orders",
      entityType: "work_order",
      entityId: workOrderId,
      action: "create",
      beforeState: null,
      afterState: {
        id: workOrderId,
        workOrderNumber: workOrderRow.workOrderNumber,
        orderDate: workOrderRow.orderDate,
        orderType: workOrderRow.orderType,
        customerId: workOrderRow.customerId,
        materialId: workOrderRow.materialId,
        originLocationId: workOrderRow.originLocationId,
        destinationLocationId: workOrderRow.destinationLocationId,
        vehicleType: workOrderRow.vehicleType,
        vehicleId: workOrderRow.vehicleId,
        driverId: workOrderRow.driverId,
        deliveryNoteNumber: workOrderRow.deliveryNoteNumber,
        deliveryOrderNumber: workOrderRow.deliveryOrderNumber,
        hasTravelAllowance: workOrderRow.hasTravelAllowance,
        travelAllowanceAmount: workOrderRow.travelAllowanceAmount,
        status: workOrderRow.status,
        createdBy: workOrderRow.createdBy,
        createdAt: workOrderRow.createdAt,
      },
      ipAddress: input.ipAddress,
    });

    // 4d. Invalidate autocomplete cache for driver & vehicle since they are now booked (inside transaction for consistency)
    const { invalidateCacheNamespace } = await import("@/lib/cache");
    await invalidateCacheNamespace("mdcache:drivers:*");
    await invalidateCacheNamespace("mdcache:vehicles:*");

    const status = workOrderRow.status;
    if (status !== "ongoing" && status !== "ready_to_process" && status !== "done") {
      throw new UnprocessableEntityError("INVALID_STATUS", `Invalid status: ${status}`);
    }

    const orderType = workOrderRow.orderType;
    if (orderType !== "trucking_material" && orderType !== "trucking_only") {
      throw new UnprocessableEntityError("INVALID_ORDER_TYPE", `Invalid orderType: ${orderType}`);
    }

    return {
      id: workOrderId,
      workOrderNumber: workOrderRow.workOrderNumber,
      displayNumber: workOrderRow.displayNumber,
      status,
      orderDate: workOrderRow.orderDate,
      orderType,
      travelAllowanceAmount: allowanceAmount,
      primaryVoucherId: null,
      createdAt: workOrderRow.createdAt ?? now,
    };
  });
}
