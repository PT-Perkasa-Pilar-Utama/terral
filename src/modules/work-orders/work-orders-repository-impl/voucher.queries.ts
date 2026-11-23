import { eq, and, desc, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { vouchers, voucherRedemptions as vr, users, workOrders, drivers } from "@/db/schema";
import type { VoucherRow } from "@/db/schema";
import { UnprocessableEntityError } from "@/lib/errors";
import { stripDeletedSuffix } from "@/lib/utils";
import type { Tx, QueryClient, NewVoucher, VoucherRedemptionRepositoryRow } from "./types";

/**
 * Updates driverId for all active vouchers of a given work order.
 */
export async function updateActiveVouchersDriverId(
  workOrderId: string,
  driverId: string,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client
    .update(vouchers)
    .set({ driverId })
    .where(and(eq(vouchers.workOrderId, workOrderId), eq(vouchers.status, "active")));
}

/**
 * Fetches all active vouchers for a given work order with a pessimistic FOR UPDATE lock.
 */
export async function findActiveVouchersByWorkOrderId(
  workOrderId: string,
  tx: Tx,
): Promise<{ id: string }[]> {
  const rows = await tx
    .select({ id: vouchers.id })
    .from(vouchers)
    .where(and(eq(vouchers.workOrderId, workOrderId), eq(vouchers.status, "active")))
    .for("update");

  return rows.flatMap((row) => (row.id ? [{ id: row.id }] : []));
}

/**
 * Insert a new voucher into the database.
 */
export async function insertVoucher(voucherInput: NewVoucher, tx?: Tx): Promise<VoucherRow> {
  const client: QueryClient = tx ?? db;
  const [row] = await client.insert(vouchers).values(voucherInput).returning();
  if (!row) {
    throw new UnprocessableEntityError(
      "GAGAL_PERSISTENSI",
      "Gagal menyimpan voucher ke basis data",
    );
  }
  return row;
}

/**
 * Updates a voucher's amount (for travel allowance nominal changes).
 */
export async function updateVoucherAmount(
  voucherId: string,
  amount: string,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client.update(vouchers).set({ amount }).where(eq(vouchers.id, voucherId));
}

/**
 * Invalidate a voucher (set status = 'invalidated' and invalidatedAt = now).
 */
export async function invalidateVoucher(voucherId: string, tx?: Tx): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client
    .update(vouchers)
    .set({ status: "invalidated", invalidatedAt: new Date() })
    .where(eq(vouchers.id, voucherId));
}

/**
 * Updates a voucher's reprint count.
 */
export async function updateVoucherReprintCount(
  voucherId: string,
  reprintCount: number,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client.update(vouchers).set({ reprintCount }).where(eq(vouchers.id, voucherId));
}

/**
 * Find all vouchers for a given work order with their redemption data, ordered by issuedAt desc.
 */
export async function findVoucherRedemptionsByWorkOrderId(
  workOrderId: string,
  tx?: Tx,
): Promise<VoucherRedemptionRepositoryRow[]> {
  const client: QueryClient = tx ?? db;

  const rows = await client
    .select({
      id: vouchers.id,
      type: vouchers.type,
      amount: vouchers.amount,
      reprintCount: vouchers.reprintCount,
      issuedAt: vouchers.issuedAt,
      status: vouchers.status,
      redeemedAt: vr.redeemedAt,
      redeemedByName: users.name,
      workOrderNumber: workOrders.workOrderNumber,
      receivedByName: drivers.name,
    })
    .from(vouchers)
    .leftJoin(vr, eq(vr.voucherId, vouchers.id))
    .leftJoin(users, eq(vr.redeemedBy, users.id))
    .innerJoin(workOrders, eq(vouchers.workOrderId, workOrders.id))
    .innerJoin(drivers, eq(sql`coalesce(${vouchers.driverId}, ${workOrders.driverId})`, drivers.id))
    .where(eq(vouchers.workOrderId, workOrderId))
    .orderBy(desc(vouchers.issuedAt));

  return rows.map((r) => {
    if (r.id === null) {
      throw new Error("Voucher ID cannot be null");
    }
    return {
      id: r.id,
      type: r.type,
      amount: r.amount,
      reprintCount: r.reprintCount,
      issuedAt: r.issuedAt,
      status: r.status,
      redeemedAt: r.redeemedAt,
      redeemedByName: r.redeemedByName,
      workOrderNumber: r.workOrderNumber ?? "",
      receivedByName: stripDeletedSuffix(r.receivedByName) ?? "",
    };
  });
}
