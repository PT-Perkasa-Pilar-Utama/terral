import { db } from "@/db/client";
import { vouchers, voucherRedemptions } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { VoucherPrintRow } from "./voucher-print.queries";
import { VOUCHER_STATUS_REDEEMED, isVoucherType, isVoucherStatus } from "./voucher-print.queries";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type QueryClient = typeof db | Tx;

/**
 * Fetches a voucher by ID (accepts both primary and additional vouchers).
 */
export async function findVoucherById(
  tx: Tx | undefined,
  voucherId: string,
): Promise<VoucherPrintRow | undefined> {
  const client = tx ?? db;
  const [row] = await client
    .select({
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      amount: vouchers.amount,
      qrToken: vouchers.qrToken,
      status: vouchers.status,
      reprintCount: vouchers.reprintCount,
      issuedAt: vouchers.issuedAt,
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
    !row.status ||
    !row.issuedAt
  ) {
    return undefined;
  }

  if (!isVoucherType(row.type) || !isVoucherStatus(row.status)) {
    return undefined;
  }

  return {
    id: row.id,
    workOrderId: row.workOrderId,
    type: row.type,
    amount: row.amount,
    qrToken: row.qrToken,
    status: row.status,
    reprintCount: row.reprintCount ?? 0,
    issuedAt: row.issuedAt,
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
  const client: QueryClient = tx ?? db;
  await client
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
  const client: QueryClient = tx ?? db;
  await client.insert(voucherRedemptions).values({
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
      issuedAt: vouchers.issuedAt,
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
    !row.status ||
    !row.issuedAt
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
    issuedAt: row.issuedAt,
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
