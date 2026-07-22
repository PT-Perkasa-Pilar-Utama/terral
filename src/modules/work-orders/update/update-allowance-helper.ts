import { ConflictError } from "@/lib/errors";
import { signQrToken } from "@/lib/qr";
import { auditService } from "@/modules/audit/audit.service";
import type { Tx } from "../work-orders-repository-impl/types";
import { insertVoucher, updateVoucherAmount } from "../work-orders-repository-impl/voucher.queries";

export type CurrentVoucher = {
  id: string;
  status: "active" | "invalidated" | "redeemed";
  qrToken: string;
} | null;

export type CurrentAdditionalVoucher = {
  id: string;
  amount: string | null;
} | null;

export async function handleAdditionalAllowanceUpdate(
  workOrderId: string,
  newAmount: number,
  driverId: string,
  currentWo: {
    primaryVoucher: CurrentVoucher;
    additionalVoucher: CurrentAdditionalVoucher;
  },
  beforeState: Record<string, unknown>,
  afterState: Record<string, unknown>,
  actorId: string,
  ipAddress: string | null,
  now: Date,
  tx: Tx,
): Promise<void> {
  const currentAdditional = currentWo.additionalVoucher
    ? Number(currentWo.additionalVoucher.amount)
    : 0;

  if (newAmount !== currentAdditional) {
    if (!currentWo.primaryVoucher || currentWo.primaryVoucher.status !== "redeemed") {
      throw new ConflictError("PRIMARY_VOUCHER_NOT_REDEEMED", "Uang jalan dimuka belum dicairkan");
    }
    if (currentWo.additionalVoucher) {
      await updateVoucherAmount(currentWo.additionalVoucher.id, newAmount.toFixed(2), tx);
      await auditService.log(tx, {
        userId: actorId,
        module: "work_orders",
        entityType: "voucher",
        entityId: currentWo.additionalVoucher.id,
        action: "update",
        beforeState: { amount: currentAdditional.toFixed(2) },
        afterState: { amount: newAmount.toFixed(2) },
        ipAddress,
      });
      beforeState.additional_travel_allowance_amount = currentAdditional.toFixed(2);
      afterState.additional_travel_allowance_amount = newAmount.toFixed(2);
    } else if (newAmount > 0) {
      const voucherId = crypto.randomUUID();
      const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
      const nonce = Buffer.from(nonceBytes).toString("base64url");
      const qrToken = await signQrToken({ voucherId, nonce });

      const voucherRow = await insertVoucher(
        {
          id: voucherId,
          workOrderId,
          type: "additional",
          amount: newAmount.toFixed(2),
          qrToken,
          status: "active",
          reprintCount: 0,
          driverId,
          issuedBy: actorId,
          issuedAt: now,
        },
        tx,
      );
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
      beforeState.additional_travel_allowance_amount = "0.00";
      afterState.additional_travel_allowance_amount = newAmount.toFixed(2);
    }
  }
}
