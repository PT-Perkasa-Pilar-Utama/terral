import { db } from "@/db/client";
import {
  findVoucherById,
  findVoucherByIdLocked,
  updateVoucherStatusToRedeemed,
  insertVoucherRedemption,
} from "../documents.repository";
import { verifyQrToken } from "@/lib/qr";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  isManualVoucherCode,
  MANUAL_VOUCHER_RATE_LIMIT_MAX,
  MANUAL_VOUCHER_RATE_LIMIT_WINDOW_SECONDS,
} from "@/lib/voucher-number";
import { auditService } from "@/modules/audit/audit.service";
import { NotFoundError, ConflictError } from "@/lib/errors";

const MANUAL_QR_TOKEN_USED = "MANUAL";

export async function voucherRedeemService(params: {
  voucherId: string;
  token: string | null;
  ipAddress: string | null;
  actorId: string;
}): Promise<{ voucher_id: string; status: "redeemed"; redeemed_at: string }> {
  const { voucherId, token, ipAddress, actorId } = params;

  if (!token) {
    throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  const isManualCode = isManualVoucherCode(token);

  // 1. Rate-limit manual redemption attempts per cashier (fail-open on Redis outage)
  if (isManualCode) {
    await enforceRateLimit({
      key: `rate-limit:voucher-manual-redeem:${actorId}`,
      maxRequests: MANUAL_VOUCHER_RATE_LIMIT_MAX,
      windowSeconds: MANUAL_VOUCHER_RATE_LIMIT_WINDOW_SECONDS,
      message: `Terlalu banyak percobaan pencairan manual. Maksimal ${MANUAL_VOUCHER_RATE_LIMIT_MAX} kali per menit.`,
    });
  }

  // 2. Fetch voucher from repository for initial non-blocking checks
  const initialVoucher = await findVoucherById(undefined, voucherId);
  if (!initialVoucher) {
    throw new NotFoundError("VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 3. Validate state transition
  if (initialVoucher.status === "redeemed") {
    throw new ConflictError("ALREADY_REDEEMED", "VOUCHER UANG JALAN SUDAH DICAIRKAN");
  }
  if (initialVoucher.status === "invalidated") {
    throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
  }

  // 4. Verify credential (8-character manual code OR signed QR token)
  if (isManualCode) {
    if (token.toLowerCase() !== initialVoucher.id.slice(0, 8).toLowerCase()) {
      throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }
  } else {
    if (token !== initialVoucher.qrToken) {
      throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }

    const qrPayload = await verifyQrToken(token);
    if (!qrPayload || qrPayload.voucherId !== voucherId) {
      throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }
  }

  const redeemedAt = new Date();
  const redemptionMethod = isManualCode ? "manual" : "qr";
  const qrTokenUsed = isManualCode ? MANUAL_QR_TOKEN_USED : token;

  // 5. Perform database updates in a single transaction with FOR UPDATE locks
  await db.transaction(async (tx) => {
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

    if (isManualCode && token.toLowerCase() !== lockedVoucher.id.slice(0, 8).toLowerCase()) {
      throw new ConflictError("QR_INVALIDATED", "VOUCHER UANG JALAN TIDAK DITEMUKAN");
    }

    // 6. Update voucher to redeemed
    await updateVoucherStatusToRedeemed(tx, voucherId, redeemedAt);

    // 7. Insert redemption row
    await insertVoucherRedemption(tx, {
      voucherId,
      workOrderId: lockedVoucher.workOrderId,
      qrTokenUsed,
      redeemedBy: actorId,
      redeemedAt,
      sourceIp: ipAddress,
    });

    // 8. Log append-only audit log row
    await auditService.log(tx, {
      userId: actorId,
      module: "documents",
      entityType: "voucher",
      entityId: voucherId,
      action: "redeem_voucher",
      beforeState: { id: voucherId, status: "active" },
      afterState: {
        id: voucherId,
        status: "redeemed",
        redeemed_at: redeemedAt,
        redemption_method: redemptionMethod,
      },
      ipAddress,
    });
  });

  return {
    voucher_id: voucherId,
    status: "redeemed",
    redeemed_at: redeemedAt.toISOString(),
  };
}
