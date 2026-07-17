import { db } from "@/db/client";
import {
  findVoucherById,
  findVoucherByIdLocked,
  updateVoucherStatusToRedeemed,
  insertVoucherRedemption,
} from "../documents.repository";
import { verifyQrToken } from "@/lib/qr";
import { auditService } from "@/modules/audit/audit.service";
import { NotFoundError, ConflictError } from "@/lib/errors";

export async function voucherRedeemService(params: {
  voucherId: string;
  token: string | null;
  ipAddress: string | null;
  actorId: string;
}): Promise<{ voucher_id: string; status: "redeemed"; redeemed_at: string }> {
  const { voucherId, token, ipAddress, actorId } = params;

  // 1. Fetch voucher from repository to do initial non-blocking checks
  const initialVoucher = await findVoucherById(undefined, voucherId);
  if (!initialVoucher) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 2. Validate state transition
  if (initialVoucher.status === "redeemed") {
    throw new ConflictError("ALREADY_REDEEMED", "VOUCHER UANG JALAN SUDAH DICAIRKAN");
  }
  if (initialVoucher.status === "invalidated") {
    throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 3. Verify cryptographic token
  if (!token || token !== initialVoucher.qrToken) {
    throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  const qrPayload = await verifyQrToken(token);
  if (!qrPayload || qrPayload.voucherId !== voucherId) {
    throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  const redeemedAt = new Date();

  // 4. Perform database updates in a single transaction with FOR UPDATE locks
  await db.transaction(async (tx) => {
    // Re-fetch inside transaction with pessimistic locking (via repository layer)
    const lockedVoucher = await findVoucherByIdLocked(tx, voucherId);

    if (!lockedVoucher) {
      throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }

    // Re-verify under lock to prevent double spend races
    if (lockedVoucher.status === "redeemed") {
      throw new ConflictError("ALREADY_REDEEMED", "VOUCHER UANG JALAN SUDAH DICAIRKAN");
    }
    if (lockedVoucher.status === "invalidated") {
      throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }

    // 5. Update voucher to redeemed
    await updateVoucherStatusToRedeemed(tx, voucherId, redeemedAt);

    // 6. Insert redemption row
    await insertVoucherRedemption(tx, {
      voucherId,
      workOrderId: lockedVoucher.workOrderId,
      qrTokenUsed: token,
      redeemedBy: actorId,
      redeemedAt,
      sourceIp: ipAddress,
    });

    // 7. Log append-only audit log row
    await auditService.log(tx, {
      userId: actorId,
      module: "documents",
      entityType: "voucher",
      entityId: voucherId,
      action: "redeem_voucher",
      beforeState: { id: voucherId, status: "active" },
      afterState: { id: voucherId, status: "redeemed", redeemed_at: redeemedAt },
      ipAddress,
    });
  });

  return {
    voucher_id: voucherId,
    status: "redeemed" as const,
    redeemed_at: redeemedAt.toISOString(),
  };
}
