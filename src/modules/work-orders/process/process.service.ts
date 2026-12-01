import { db } from "@/db/client";
import { NotFoundError, InvalidTransitionError, UnprocessableEntityError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import {
  findWorkOrderProcessDetailsById,
  findWorkOrderAttachments,
  findActiveVouchersByWorkOrderId,
  insertWorkOrderVolume,
  invalidateVoucher,
  updateWorkOrderStatusToDone,
} from "../work-orders.repository";
import { MANDATORY_ATTACHMENT_CATEGORIES } from "@terral/shared";
import { calculateVolumeConversion } from "./volume-conversion";
import type { ProcessWorkOrderRequest, ProcessWorkOrderResponse } from "./process.schema";

export type ProcessWorkOrderServiceInput = ProcessWorkOrderRequest & {
  workOrderId: string;
  actorId: string;
  ipAddress: string | null;
};

/**
 * Service to process a work order, moving it from ready_to_process to done.
 * Recomputes volume values, validates attachments, assigns display_number,
 * auto-invalidates any remaining active vouchers, and records audit logs inside a transaction.
 */
export async function processService(
  input: ProcessWorkOrderServiceInput,
): Promise<ProcessWorkOrderResponse["data"]> {
  const { workOrderId, actorId, ipAddress, volume } = input;

  return await db.transaction(async (tx) => {
    // 1. Fetch SPK details
    const wo = await findWorkOrderProcessDetailsById(workOrderId, tx);
    if (!wo) {
      throw new NotFoundError("SPK tidak ditemukan");
    }

    // 2. Validate current status
    if (wo.status !== "ready_to_process") {
      throw new InvalidTransitionError("Transisi status tidak diizinkan");
    }

    // 3. Validate mandatory attachments are present
    const attachmentsList = await findWorkOrderAttachments(workOrderId, tx);

    const presentCategories = new Set(attachmentsList.map((a) => a.category));
    const missingCategories = MANDATORY_ATTACHMENT_CATEGORIES.filter(
      (c) => !presentCategories.has(c),
    );

    if (missingCategories.length > 0) {
      throw new UnprocessableEntityError(
        "ATTACHMENT_CATEGORY_MISSING",
        `Lampiran wajib belum lengkap. Kategori yang kurang: ${missingCategories.join(", ")}`,
      );
    }

    // 4. Calculate derived volumes
    const conversions = calculateVolumeConversion(
      volume.loading_volume_tons,
      volume.unloading_volume_tons,
      volume.density_tons,
      volume.density_m3,
    );

    // 5. Compose display number
    const ot = wo.orderType === "trucking_material" ? "TM" : "TO";
    const vt = wo.vehicleType === "internal" ? "INT" : "EXT";
    const displayNumber = `${ot}.${vt}.${wo.workOrderNumber}`;

    const now = new Date();

    // 6. Insert Work Order Volume
    await insertWorkOrderVolume(
      {
        workOrderId,
        volumeUnit: volume.volume_unit,
        densityTons: volume.density_tons.toString(),
        densityM3: volume.density_m3.toString(),
        loadingVolumeTons: volume.loading_volume_tons.toString(),
        unloadingVolumeTons: volume.unloading_volume_tons.toString(),
        loadingVolumeM3: conversions.loadingVolumeM3.toString(),
        unloadingVolumeM3: conversions.unloadingVolumeM3.toString(),
        volumeDifferenceTons: conversions.volumeDifferenceTons.toString(),
        volumeDifferenceM3: conversions.volumeDifferenceM3.toString(),
      },
      tx,
    );

    // 7. Update status to done
    const updatedWo = await updateWorkOrderStatusToDone(
      workOrderId,
      displayNumber,
      now,
      actorId,
      tx,
    );

    // 8. Log Audit Trail
    await auditService.log(tx, {
      userId: actorId,
      module: "work_orders",
      entityType: "work_order",
      entityId: workOrderId,
      action: "process",
      beforeState: { id: workOrderId, status: "ready_to_process" },
      afterState: { id: workOrderId, status: "done", displayNumber },
      ipAddress,
    });

    // 9. Auto-invalidate active vouchers (primary + additional) and record per-voucher audit logs
    const activeVouchers = await findActiveVouchersByWorkOrderId(workOrderId, tx);
    for (const activeVoucher of activeVouchers) {
      await invalidateVoucher(activeVoucher.id, tx);
      await auditService.log(tx, {
        userId: actorId,
        module: "work_orders",
        entityType: "voucher",
        entityId: activeVoucher.id,
        action: "update",
        beforeState: { id: activeVoucher.id, status: "active" },
        afterState: { id: activeVoucher.id, status: "invalidated" },
        ipAddress,
      });
    }

    return {
      id: updatedWo.id,
      status: "done",
      display_number: updatedWo.displayNumber,
      completed_at: updatedWo.completedAt.toISOString(),
    };
  });
}
