import { db } from "@/db/client";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { signQrToken } from "@/lib/qr";
import { auditService } from "@/modules/audit/audit.service";
import { findWorkOrderDetailById, insertVoucher } from "../work-orders.repository";

export type AdditionalAllowanceServiceInput = {
  workOrderId: string;
  amount: number;
  actorId: string;
  ipAddress: string | null;
};

export type AdditionalAllowanceServiceOutput = {
  id: string;
  additional_voucher_id: string;
  additional_travel_allowance_amount: number;
  total_travel_allowance_amount: number;
};

/**
 * Service to handle addition of an additional travel allowance voucher.
 * Enforces primary voucher redemption, uniqueness of additional voucher,
 * QR code signing, and auditing within a single transaction.
 */
export async function additionalTravelAllowanceService(
  input: AdditionalAllowanceServiceInput,
): Promise<AdditionalAllowanceServiceOutput> {
  const { workOrderId, amount, actorId, ipAddress } = input;
  const now = new Date();

  // 1. Fetch work order detail with vouchers
  const currentWo = await findWorkOrderDetailById(workOrderId);
  if (!currentWo) {
    throw new NotFoundError("Surat Perintah Kerja tidak ditemukan");
  }

  // 2. Reject if primary voucher status is not redeemed
  if (!currentWo.primaryVoucher || currentWo.primaryVoucher.status !== "redeemed") {
    throw new ConflictError("PRIMARY_VOUCHER_NOT_REDEEMED", "Uang jalan dimuka belum dicairkan");
  }

  // 3. Reject if a non-invalidated additional voucher already exists
  if (currentWo.additionalVoucher) {
    throw new ConflictError(
      "ADDITIONAL_VOUCHER_EXISTS",
      "Voucher tambahan non-invalidated sudah ada untuk SPK ini",
    );
  }

  return await db.transaction(async (tx) => {
    // 4. Generate new voucher info
    const voucherId = crypto.randomUUID();
    const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
    const nonce = Buffer.from(nonceBytes).toString("base64url");
    const qrToken = await signQrToken({ voucherId, nonce });

    // 5. Insert the new voucher row
    const voucherRow = await insertVoucher(
      {
        id: voucherId,
        workOrderId,
        type: "additional",
        amount: amount.toFixed(2),
        qrToken,
        status: "active",
        reprintCount: 0,
        driverId: currentWo.driver.id,
        issuedBy: actorId,
        issuedAt: now,
      },
      tx,
    );

    // 6. Log audit trail inside the same transaction
    await auditService.log(tx, {
      userId: actorId,
      module: "work_orders",
      entityType: "voucher",
      entityId: voucherId,
      action: "add_additional_allowance",
      beforeState: null,
      afterState: {
        id: voucherId,
        workOrderId,
        type: "additional",
        amount: voucherRow.amount,
        status: voucherRow.status,
        issuedBy: voucherRow.issuedBy,
        issuedAt: voucherRow.issuedAt,
      },
      ipAddress,
    });

    const previousAdditionalAmount = currentWo.additionalVoucher?.amount ?? "0.00";

    await auditService.log(tx, {
      userId: actorId,
      module: "work_orders",
      entityType: "work_order",
      entityId: workOrderId,
      action: "update",
      beforeState: {
        additional_travel_allowance_amount: previousAdditionalAmount,
      },
      afterState: {
        additional_travel_allowance_amount: amount.toFixed(2),
      },
      ipAddress,
    });

    const primaryAmount = Math.round(parseFloat(currentWo.travelAllowanceAmount));
    const additionalAmount = amount;
    const totalAmount = primaryAmount + additionalAmount;

    return {
      id: workOrderId,
      additional_voucher_id: voucherId,
      additional_travel_allowance_amount: additionalAmount,
      total_travel_allowance_amount: totalAmount,
    };
  });
}
