import { db } from "@/db/client";
import {
  workOrders,
  vouchers,
  customers,
  vehicles,
  materials,
  workOrderVolumes,
} from "@/db/schema";
import type { WorkOrderRow, VoucherRow } from "@/db/schema";
import { eq, and, or, ilike, count, desc, asc, gte, lte, sql, ne } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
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

export type FindWorkOrdersParams = {
  page: number;
  limit: number;
  sort: string;
  order: "asc" | "desc";
  status?: "ongoing" | "ready_to_process" | "done" | undefined;
  q?: string | undefined;
  customer_id?: string | undefined;
  order_date_from?: string | undefined;
  order_date_to?: string | undefined;
};

export type WorkOrderSearchResultRow = {
  id: string | null;
  work_order_number: string | null;
  display_number: string | null;
  delivery_note_number: string | null;
  delivery_order_number: string | null;
  customer: {
    id: string | null;
    code: string | null;
    name: string | null;
  } | null;
  order_type: string | null;
  vehicle_type: string | null;
  order_date: string | null;
  completion_date: string | null;
  material: {
    id: string | null;
    name: string | null;
  } | null;
  plate_number: string | null;
  status: string | null;
  travel_allowance_amount: string | null;
  additional_travel_allowance_amount: string | null;
  primary_voucher_status: string | null;
  additional_voucher_status: string | null;
  created_at: Date | null;
  updated_at: Date | null;
};

export async function findWorkOrders(
  params: FindWorkOrdersParams,
  tx?: Tx,
): Promise<WorkOrderSearchResultRow[]> {
  const client: QueryClient = tx ?? db;
  const offset = (params.page - 1) * params.limit;

  const conditions = [];

  if (params.status) {
    conditions.push(eq(workOrders.status, params.status));
  }

  if (params.customer_id) {
    conditions.push(eq(workOrders.customerId, params.customer_id));
  }

  if (params.order_date_from) {
    conditions.push(gte(workOrders.orderDate, params.order_date_from));
  }

  if (params.order_date_to) {
    conditions.push(lte(workOrders.orderDate, params.order_date_to));
  }

  if (params.q) {
    const searchPattern = `%${params.q}%`;
    conditions.push(
      or(
        ilike(workOrders.workOrderNumber, searchPattern),
        ilike(workOrders.displayNumber, searchPattern),
        ilike(workOrders.deliveryNoteNumber, searchPattern),
        ilike(workOrders.deliveryOrderNumber, searchPattern),
      ),
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  let orderByClause;
  const sortDirection = params.order === "asc" ? asc : desc;

  if (params.sort === "work_order_number") {
    orderByClause = sortDirection(workOrders.workOrderNumber);
  } else if (params.sort === "display_number") {
    orderByClause = sortDirection(workOrders.displayNumber);
  } else if (params.sort === "order_date") {
    orderByClause = sortDirection(workOrders.orderDate);
  } else {
    orderByClause = sortDirection(workOrders.createdAt);
  }

  const primaryVouchers = alias(vouchers, "primary_vouchers");
  const additionalVouchers = alias(vouchers, "additional_vouchers");

  return await client
    .select({
      id: workOrders.id,
      work_order_number: workOrders.workOrderNumber,
      display_number: workOrders.displayNumber,
      delivery_note_number: workOrders.deliveryNoteNumber,
      delivery_order_number: workOrders.deliveryOrderNumber,
      customer: {
        id: customers.id,
        code: customers.code,
        name: customers.name,
      },
      order_type: workOrders.orderType,
      vehicle_type: workOrders.vehicleType,
      order_date: workOrders.orderDate,
      completion_date: workOrderVolumes.completionDate,
      material: {
        id: materials.id,
        name: materials.name,
      },
      plate_number: vehicles.plateNumber,
      status: workOrders.status,
      travel_allowance_amount: workOrders.travelAllowanceAmount,
      additional_travel_allowance_amount: additionalVouchers.amount,
      primary_voucher_status: primaryVouchers.status,
      additional_voucher_status: additionalVouchers.status,
      created_at: workOrders.createdAt,
      updated_at: sql<Date | null>`case when ${workOrders.updatedAt} = ${workOrders.createdAt} then null else ${workOrders.updatedAt} end`,
    })
    .from(workOrders)
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(workOrderVolumes, eq(workOrders.id, workOrderVolumes.workOrderId))
    .leftJoin(
      primaryVouchers,
      and(
        eq(workOrders.id, primaryVouchers.workOrderId),
        eq(primaryVouchers.type, "primary"),
        ne(primaryVouchers.status, "invalidated"),
      ),
    )
    .leftJoin(
      additionalVouchers,
      and(
        eq(workOrders.id, additionalVouchers.workOrderId),
        eq(additionalVouchers.type, "additional"),
        ne(additionalVouchers.status, "invalidated"),
      ),
    )
    .where(whereClause)
    .orderBy(orderByClause)
    .limit(params.limit)
    .offset(offset);
}

export async function countWorkOrders(
  params: Omit<FindWorkOrdersParams, "page" | "limit" | "sort" | "order">,
  tx?: Tx,
): Promise<number> {
  const client: QueryClient = tx ?? db;

  const conditions = [];

  if (params.status) {
    conditions.push(eq(workOrders.status, params.status));
  }

  if (params.customer_id) {
    conditions.push(eq(workOrders.customerId, params.customer_id));
  }

  if (params.order_date_from) {
    conditions.push(gte(workOrders.orderDate, params.order_date_from));
  }

  if (params.order_date_to) {
    conditions.push(lte(workOrders.orderDate, params.order_date_to));
  }

  if (params.q) {
    const searchPattern = `%${params.q}%`;
    conditions.push(
      or(
        ilike(workOrders.workOrderNumber, searchPattern),
        ilike(workOrders.displayNumber, searchPattern),
        ilike(workOrders.deliveryNoteNumber, searchPattern),
        ilike(workOrders.deliveryOrderNumber, searchPattern),
      ),
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [result] = await client.select({ total: count() }).from(workOrders).where(whereClause);

  return result?.total ?? 0;
}
