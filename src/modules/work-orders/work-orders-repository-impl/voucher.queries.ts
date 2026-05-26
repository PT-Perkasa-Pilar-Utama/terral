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
