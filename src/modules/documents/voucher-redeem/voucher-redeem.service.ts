import { db } from "@/db/client";
import { vouchers } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  findVoucherById,
  updateVoucherStatusToRedeemed,
  insertVoucherRedemption,
  findWorkOrderPrintDetails,
} from "../documents.repository";
import { verifyQrToken } from "@/lib/qr";
import { auditService } from "@/modules/audit/audit.service";
import { NotFoundError, ConflictError } from "@/lib/errors";
import { renderVoucherRedemptionHtml } from "./voucher-redeem-html";

/**
 * Validates, transitions, and redeems the physical QR voucher.
 * Inside a transaction, updates the voucher status, logs redemption details, and registers the audit row.
 */
export async function voucherRedeemService(params: {
  voucherId: string;
  token: string | null;
  ipAddress: string | null;
}): Promise<{ html: string }> {
  const { voucherId, token, ipAddress } = params;

  // 1. Fetch voucher from repository to do initial non-blocking checks
  const initialVoucher = await findVoucherById(undefined, voucherId);
  if (!initialVoucher) {
    throw new NotFoundError("Voucher tidak ditemukan");
  }

  // 2. Validate state transition
  if (initialVoucher.status === "redeemed") {
    throw new ConflictError("ALREADY_REDEEMED", "Voucher sudah dicairkan sebelumnya.");
  }
  if (initialVoucher.status === "invalidated") {
    throw new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa.");
  }

  // 3. Verify cryptographic token
  if (!token || token !== initialVoucher.qrToken) {
    throw new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa.");
  }

  const qrPayload = await verifyQrToken(token);
  if (!qrPayload || qrPayload.voucherId !== voucherId) {
    throw new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa.");
  }

  const redeemedAt = new Date();

  // 4. Perform database updates in a single transaction with FOR UPDATE locks
  await db.transaction(async (tx) => {
    // Re-fetch inside transaction with pessimistic locking
    const [lockedVoucher] = await tx
      .select()
      .from(vouchers)
      .where(eq(vouchers.id, voucherId))
      .for("update");

    if (!lockedVoucher) {
      throw new NotFoundError("Voucher tidak ditemukan");
    }

    // Re-verify under lock to prevent double spend races
    if (lockedVoucher.status === "redeemed") {
      throw new ConflictError("ALREADY_REDEEMED", "Voucher sudah dicairkan sebelumnya.");
    }
    if (lockedVoucher.status === "invalidated") {
      throw new ConflictError("QR_INVALIDATED", "Token QR tidak valid atau sudah kedaluwarsa.");
    }

    // 5. Update voucher to redeemed
    await updateVoucherStatusToRedeemed(tx, voucherId, redeemedAt);

    // 6. Insert redemption row
    await insertVoucherRedemption(tx, {
      voucherId,
      workOrderId: lockedVoucher.workOrderId,
      qrTokenUsed: token,
      redeemedBy: null,
      redeemedAt,
      sourceIp: ipAddress,
    });

    // 7. Log append-only audit log row
    await auditService.log(tx, {
      userId: null,
      module: "documents",
      entityType: "voucher",
      entityId: voucherId,
      action: "redeem_voucher",
      beforeState: { id: voucherId, status: "active" },
      afterState: { id: voucherId, status: "redeemed", redeemed_at: redeemedAt },
      ipAddress,
    });
  });

  // 8. Load work order details to enrich success response
  const wo = await findWorkOrderPrintDetails(initialVoucher.workOrderId);

  // 9. Format display items
  const formattedAmount = `Rp. ${Number(initialVoucher.amount).toLocaleString("id-ID")}.-`;
  const timestampStr = redeemedAt.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  // 10. Generate beautiful success HTML
  const html = renderVoucherRedemptionHtml({
    success: true,
    message: "Voucher berhasil dicairkan. Mohon periksa bukti di aplikasi.",
    amount: formattedAmount,
    driverName: wo?.driverName,
    vehiclePlate: wo?.vehiclePlate,
    destinationName: wo?.destinationName,
    timestamp: timestampStr,
  });

  return { html };
}
