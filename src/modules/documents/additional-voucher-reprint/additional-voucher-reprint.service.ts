import { db } from "@/db/client";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { auditService } from "@/modules/audit/audit.service";
import { findVoucherRowById, findVoucherByIdLocked } from "../documents.repository";
import { updateVoucherReprintCount } from "@/modules/work-orders/work-orders.repository";
import type { AdditionalVoucherReprintResponse } from "./additional-voucher-reprint.schema";

export type AdditionalVoucherReprintInput = {
  id: string;
  actorId: string;
  ipAddress: string | null;
};

export async function additionalVoucherReprintService(
  input: AdditionalVoucherReprintInput,
): Promise<AdditionalVoucherReprintResponse["data"]> {
  const { id, actorId, ipAddress } = input;

  // 1. Fetch voucher
  const oldVoucher = await findVoucherRowById(undefined, id);
  if (!oldVoucher) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 2. Enforce type is additional
  if (oldVoucher.type !== "additional") {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 3. Enforce status is active (already redeemed/invalidated cannot be reprinted)
  if (oldVoucher.status !== "active") {
    throw new ConflictError("VOUCHER_NOT_REDEEMABLE", "Voucher tidak dapat dicetak ulang");
  }

  const nextReprintCount = oldVoucher.reprintCount + 1;

  await db.transaction(async (tx) => {
    // Prevent race conditions: re-fetch and lock status
    const lockedVoucher = await findVoucherByIdLocked(tx, id);
    if (!lockedVoucher || lockedVoucher.status !== "active") {
      throw new ConflictError("VOUCHER_NOT_REDEEMABLE", "Voucher tidak dapat dicetak ulang");
    }

    // 4. Simply update reprint count on existing voucher row (AC-26.02)
    // Additional vouchers cannot have nominal changed post-creation, so reprint is always simple.
    await updateVoucherReprintCount(id, nextReprintCount, tx);

    // 5. Audit log entry capturing existing voucher ID, status, and qrToken
    await auditService.log(tx, {
      userId: actorId,
      module: "documents",
      entityType: "voucher",
      entityId: id,
      action: "reprint_voucher",
      beforeState: {
        id,
        status: oldVoucher.status,
        qr_token: oldVoucher.qrToken,
      },
      afterState: {
        id,
        status: oldVoucher.status,
        qr_token: oldVoucher.qrToken,
        reprint_count: nextReprintCount,
      },
      ipAddress,
    });
  });

  return {
    voucher_id: id,
    status: "active",
    reprint_count: nextReprintCount,
    print_url: `/print/additional-vouchers/${id}`,
  };
}
