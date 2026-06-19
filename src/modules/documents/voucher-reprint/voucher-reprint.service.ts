import { db } from "@/db/client";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { signQrToken } from "@/lib/qr";
import { auditService } from "@/modules/audit/audit.service";
import { findVoucherRowById, findVoucherByIdLocked } from "../documents.repository";
import {
  invalidateVoucher,
  insertVoucher,
  updateVoucherReprintCount,
  findWorkOrderDetailById,
} from "@/modules/work-orders/work-orders.repository";
import type { VoucherReprintResponse } from "./voucher-reprint.schema";

export type VoucherReprintInput = {
  voucherId: string;
  actorId: string;
  ipAddress: string | null;
};

export async function voucherReprintService(
  input: VoucherReprintInput,
): Promise<VoucherReprintResponse> {
  const { voucherId, actorId, ipAddress } = input;
  const now = new Date();

  // 1. Fetch voucher
  const oldVoucher = await findVoucherRowById(undefined, voucherId);
  if (!oldVoucher) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 2. Enforce type is primary
  if (oldVoucher.type !== "primary") {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 3. Enforce status is active (already redeemed/invalidated cannot be reprinted)
  // VOUCHER_NOT_REDEEMABLE is reused for reprint since both share the same constraint:
  // already redeemed or invalidated vouchers cannot be reprinted.
  if (oldVoucher.status !== "active") {
    throw new ConflictError("VOUCHER_NOT_REDEEMABLE", "Voucher tidak dapat dicetak ulang");
  }

  // 4. Fetch the work order to check travel allowance amount
  const workOrder = await findWorkOrderDetailById(oldVoucher.workOrderId);
  if (!workOrder) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  const currentAmount = Number(oldVoucher.amount);
  const targetAmount = Number(workOrder.travelAllowanceAmount);
  const nominalChanged = currentAmount !== targetAmount;

  if (nominalChanged) {
    // QR Code will be refreshed when there is a change in the travel allowance amount (AC-26.02)
    const newVoucherId = crypto.randomUUID();
    const nextReprintCount = oldVoucher.reprintCount + 1;

    // Generate new QR token
    const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
    const nonce = Buffer.from(nonceBytes).toString("base64url");
    const qrToken = await signQrToken({ voucherId: newVoucherId, nonce });

    await db.transaction(async (tx) => {
      // Prevent race conditions: re-fetch and lock status
      const lockedVoucher = await findVoucherByIdLocked(tx, voucherId);
      if (!lockedVoucher || lockedVoucher.status !== "active") {
        throw new ConflictError("VOUCHER_NOT_REDEEMABLE", "Voucher tidak dapat dicetak ulang");
      }

      // Invalidate old voucher
      await invalidateVoucher(voucherId, tx);

      // Insert new active voucher with the updated amount
      await insertVoucher(
        {
          id: newVoucherId,
          workOrderId: oldVoucher.workOrderId,
          type: "primary",
          amount: workOrder.travelAllowanceAmount,
          qrToken,
          status: "active",
          reprintCount: nextReprintCount,
          issuedBy: actorId,
          issuedAt: now,
        },
        tx,
      );

      // Audit log entry capturing superseded voucher ID and new QR token
      await auditService.log(tx, {
        userId: actorId,
        module: "documents",
        entityType: "voucher",
        entityId: newVoucherId,
        action: "reprint_voucher",
        beforeState: {
          id: voucherId,
          status: oldVoucher.status,
          qr_token: oldVoucher.qrToken,
        },
        afterState: {
          id: newVoucherId,
          status: "active",
          qr_token: qrToken,
          reprint_count: nextReprintCount,
        },
        ipAddress,
      });
    });

    return {
      success: true,
      data: {
        voucher_id: newVoucherId,
        status: "active",
        reprint_count: nextReprintCount,
        print_url: `/print/vouchers/${newVoucherId}`,
      },
    };
  } else {
    // QR Code does not change on simple reprint (AC-26.02)
    const nextReprintCount = oldVoucher.reprintCount + 1;

    await db.transaction(async (tx) => {
      // Prevent race conditions: re-fetch and lock status
      const lockedVoucher = await findVoucherByIdLocked(tx, voucherId);
      if (!lockedVoucher || lockedVoucher.status !== "active") {
        throw new ConflictError("VOUCHER_NOT_REDEEMABLE", "Voucher tidak dapat dicetak ulang");
      }

      // Simply update reprint count on existing voucher row
      await updateVoucherReprintCount(voucherId, nextReprintCount, tx);

      // Log reprint action with same QR token and updated count
      await auditService.log(tx, {
        userId: actorId,
        module: "documents",
        entityType: "voucher",
        entityId: voucherId,
        action: "reprint_voucher",
        beforeState: {
          id: voucherId,
          status: oldVoucher.status,
          qr_token: oldVoucher.qrToken,
        },
        afterState: {
          id: voucherId,
          status: oldVoucher.status,
          qr_token: oldVoucher.qrToken,
          reprint_count: nextReprintCount,
        },
        ipAddress,
      });
    });

    return {
      success: true,
      data: {
        voucher_id: voucherId,
        status: "active",
        reprint_count: nextReprintCount,
        print_url: `/print/vouchers/${voucherId}`,
      },
    };
  }
}
