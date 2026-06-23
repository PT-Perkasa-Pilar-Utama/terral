import { db } from "@/db/client";
import { vouchers, voucherRedemptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { VoucherPrintRow } from "./voucher-print.queries";
import { VOUCHER_STATUS_REDEEMED, isVoucherType, isVoucherStatus } from "./voucher-print.queries";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type QueryClient = typeof db | Tx;

/**
 * Fetches a voucher by ID (accepts both primary and additional vouchers).
 */
export async function findVoucherById(
  tx: Tx | undefined,
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const executor: QueryClient = tx ?? db;
  const [row] = await executor
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
      reprintCount: vouchers.reprintCount,
    })
    .from(vouchers)
    .where(eq(vouchers.id, voucherId))
    .limit(1);

  if (
    !row ||
    !row.id ||
    !row.workOrderId ||
    !row.type ||
    !row.amount ||
    !row.qrToken ||
    !row.status
  ) {
    return undefined;
  }

  const { type, status } = row;
  if (!isVoucherType(type) || !isVoucherStatus(status)) {
    return undefined;
  }

  return {
    id: row.id,
    workOrderId: row.workOrderId,
    type,
    amount: row.amount,
    qrToken: row.qrToken,
    status,
    reprintCount: row.reprintCount ?? 0,
  };
}

/**
 * Updates a voucher's status to redeemed and records the timestamp.
 */
export async function updateVoucherStatusToRedeemed(
  tx: Tx | undefined,
  voucherId: string,
  redeemedAt: Date,
): Promise<void> {
  const executor: QueryClient = tx ?? db;
  await executor
    .update(vouchers)
    .set({
      status: VOUCHER_STATUS_REDEEMED,
      redeemedAt,
    })
    .where(eq(vouchers.id, voucherId));
}

/**
 * Inserts a new voucher redemption log.
 */
export async function insertVoucherRedemption(
  tx: Tx | undefined,
  values: {
    voucherId: string;
    workOrderId: string;
    qrTokenUsed: string;
    redeemedBy: string | null;
    redeemedAt: Date;
    sourceIp: string | null;
  },
): Promise<void> {
  const executor: QueryClient = tx ?? db;
  await executor.insert(voucherRedemptions).values({
    voucherId: values.voucherId,
    workOrderId: values.workOrderId,
    qrTokenUsed: values.qrTokenUsed,
    redeemedBy: values.redeemedBy,
    redeemedAt: values.redeemedAt,
    sourceIp: values.sourceIp,
  });
}

/**
 * Fetches a voucher by ID with a pessimistic FOR UPDATE lock inside a transaction.
 * Used by the redeem service to prevent double-spend races.
 */
export async function findVoucherByIdLocked(
  tx: Tx,
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const [row] = await tx
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
      reprintCount: vouchers.reprintCount,
    })
    .from(vouchers)
    .where(eq(vouchers.id, voucherId))
    .for("update");

  if (
    !row ||
    !row.id ||
    !row.workOrderId ||
    !row.type ||
    !row.amount ||
    !row.qrToken ||
    !row.status
  ) {
    return undefined;
  }

  const { type, status } = row;
  if (!isVoucherType(type) || !isVoucherStatus(status)) {
    return undefined;
  }

  return {
    id: row.id,
    workOrderId: row.workOrderId,
    type,
    amount: row.amount,
    qrToken: row.qrToken,
    status,
    reprintCount: row.reprintCount,
  };
}

/**
 * Fetches the full voucher row by ID.
 */
export async function findVoucherRowById(
  tx: Tx | undefined,
  voucherId: string,
): Promise<typeof vouchers.$inferSelect | undefined> {
  const executor: QueryClient = tx ?? db;
  const [row] = await executor.select().from(vouchers).where(eq(vouchers.id, voucherId)).limit(1);
  return row;
}
