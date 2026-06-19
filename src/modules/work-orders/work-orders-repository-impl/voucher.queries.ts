import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { vouchers } from "@/db/schema";
import type { VoucherRow } from "@/db/schema";
import { UnprocessableEntityError } from "@/lib/errors";
import type { Tx, QueryClient, NewVoucher } from "./types";

/**
 * Insert a new voucher into the database.
 */
export async function insertVoucher(voucherInput: NewVoucher, tx?: Tx): Promise<VoucherRow> {
  const client: QueryClient = tx ?? db;
  const [row] = await client.insert(vouchers).values(voucherInput).returning();
  if (!row) {
    throw new UnprocessableEntityError(
      "DATABASE_WRITE_FAILED",
      "Gagal menyimpan Voucher Uang Jalan ke database",
    );
  }
  return row;
}

/**
 * Update the amount of a voucher.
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
 * Invalidate an active voucher.
 */
export async function invalidateVoucher(voucherId: string, tx?: Tx): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client
    .update(vouchers)
    .set({ status: "invalidated", invalidatedAt: new Date() })
    .where(eq(vouchers.id, voucherId));
}

/**
 * Update the reprint count of a voucher.
 */
export async function updateVoucherReprintCount(
  voucherId: string,
  reprintCount: number,
  tx?: Tx,
): Promise<void> {
  const client: QueryClient = tx ?? db;
  await client.update(vouchers).set({ reprintCount }).where(eq(vouchers.id, voucherId));
}
