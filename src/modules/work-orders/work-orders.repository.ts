import { db } from "@/db/client";
import { workOrders, vouchers } from "@/db/schema";
import type { WorkOrderRow, VoucherRow } from "@/db/schema";
import { eq } from "drizzle-orm";
import { UnprocessableEntityError } from "@/lib/errors";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type QueryClient = typeof db | Tx;

export type NewWorkOrder = typeof workOrders.$inferInsert;
export type NewVoucher = typeof vouchers.$inferInsert;

/**
 * Check if a delivery note number already exists in the database.
 */
export async function checkDeliveryNoteNumberExists(
  deliveryNoteNumber: string,
  tx?: Tx,
): Promise<boolean> {
  const client: QueryClient = tx ?? db;
  const rows = await client
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(eq(workOrders.deliveryNoteNumber, deliveryNoteNumber))
    .limit(1);

  return rows.length > 0;
}

/**
 * Check if a delivery order number already exists in the database.
 */
export async function checkDeliveryOrderNumberExists(
  deliveryOrderNumber: string,
  tx?: Tx,
): Promise<boolean> {
  const client: QueryClient = tx ?? db;
  const rows = await client
    .select({ id: workOrders.id })
    .from(workOrders)
    .where(eq(workOrders.deliveryOrderNumber, deliveryOrderNumber))
    .limit(1);

  return rows.length > 0;
}

/**
 * Insert a new work order into the database.
 */
export async function insertWorkOrder(
  workOrderInput: NewWorkOrder,
  tx?: Tx,
): Promise<WorkOrderRow> {
  const client: QueryClient = tx ?? db;
  const [row] = await client.insert(workOrders).values(workOrderInput).returning();
  if (!row) {
    throw new UnprocessableEntityError(
      "DATABASE_WRITE_FAILED",
      "Gagal menyimpan Surat Perintah Kerja ke database",
    );
  }
  return row;
}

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
