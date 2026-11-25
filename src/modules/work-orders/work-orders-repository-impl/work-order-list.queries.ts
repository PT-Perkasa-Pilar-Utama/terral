import { db } from "@/db/client";
import { workOrders, vouchers, customers, vehicles, materials, drivers } from "@/db/schema";
import { eq, and, count, desc, asc, sql, ne } from "drizzle-orm";
import type { WorkOrderSearchColumn } from "../list/list.schema";
import type { Tx, QueryClient } from "./types";
import {
  woListDestinationLocation,
  buildWorkOrderListWhere,
  resolveWorkOrderPrimarySort,
} from "./work-order-list-search.helpers";

export type FindWorkOrdersParams = {
  page: number;
  limit: number;
  sort?: "work_order_number" | "order_date" | "submitted_at" | "completed_at" | undefined;
  order?: "asc" | "desc" | undefined;
  status?: "ongoing" | "ready_to_process" | "done" | undefined;
  q?: string | undefined;
  searchColumns?: WorkOrderSearchColumn[] | undefined;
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
  driver?: {
    id: string | null;
    name: string | null;
  } | null;
  destination_location?: {
    id: string | null;
    name: string | null;
  } | null;
  vehicle_type: string | null;
  order_date: string | null;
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
  primary_voucher_id: string | null;
  additional_voucher_id: string | null;
  created_at: Date | null;
  updated_at: Date | null;
  completed_at?: Date | null;
  submitted_at?: Date | null;
  order_date_set_at?: Date | null;
};

export async function findWorkOrders(
  params: FindWorkOrdersParams,
  tx?: Tx,
): Promise<WorkOrderSearchResultRow[]> {
  const client: QueryClient = tx ?? db;
  const offset = (params.page - 1) * params.limit;

  const { whereClause } = buildWorkOrderListWhere(params);
  const primarySort = resolveWorkOrderPrimarySort(params.sort, params.order, params.status);

  const primaryVouchers = client
    .selectDistinctOn([vouchers.workOrderId], {
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      status: vouchers.status,
    })
    .from(vouchers)
    .where(and(eq(vouchers.type, "primary"), ne(vouchers.status, "invalidated")))
    .orderBy(vouchers.workOrderId, desc(vouchers.issuedAt))
    .as("primary_vouchers");

  const additionalVouchers = client
    .selectDistinctOn([vouchers.workOrderId], {
      id: vouchers.id,
      workOrderId: vouchers.workOrderId,
      type: vouchers.type,
      status: vouchers.status,
      amount: vouchers.amount,
    })
    .from(vouchers)
    .where(and(eq(vouchers.type, "additional"), ne(vouchers.status, "invalidated")))
    .orderBy(vouchers.workOrderId, desc(vouchers.issuedAt))
    .as("additional_vouchers");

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
      driver: {
        id: drivers.id,
        name: drivers.name,
      },
      destination_location: {
        id: woListDestinationLocation.id,
        name: woListDestinationLocation.name,
      },
      vehicle_type: workOrders.vehicleType,
      order_date: workOrders.orderDate,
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
      primary_voucher_id: primaryVouchers.id,
      additional_voucher_id: additionalVouchers.id,
      created_at: workOrders.createdAt,
      updated_at: sql<Date | null>`case when ${workOrders.updatedAt} = ${workOrders.createdAt} then null else ${workOrders.updatedAt} end`,
      completed_at: workOrders.completedAt,
      submitted_at: workOrders.submittedAt,
      order_date_set_at: workOrders.orderDateSetAt,
    })
    .from(workOrders)
    .innerJoin(customers, eq(workOrders.customerId, customers.id))
    .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
    .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
    .innerJoin(
      woListDestinationLocation,
      eq(workOrders.destinationLocationId, woListDestinationLocation.id),
    )
    .leftJoin(materials, eq(workOrders.materialId, materials.id))
    .leftJoin(primaryVouchers, eq(workOrders.id, primaryVouchers.workOrderId))
    .leftJoin(additionalVouchers, eq(workOrders.id, additionalVouchers.workOrderId))
    .where(whereClause)
    .orderBy(primarySort, desc(workOrders.createdAt), asc(workOrders.id))
    .limit(params.limit)
    .offset(offset);
}

export async function countWorkOrders(
  params: Omit<FindWorkOrdersParams, "page" | "limit" | "sort" | "order">,
  tx?: Tx,
): Promise<number> {
  const client: QueryClient = tx ?? db;
  const { whereClause, needsRelationJoins } = buildWorkOrderListWhere(params);

  if (needsRelationJoins) {
    const [result] = await client
      .select({ total: count() })
      .from(workOrders)
      .innerJoin(customers, eq(workOrders.customerId, customers.id))
      .innerJoin(vehicles, eq(workOrders.vehicleId, vehicles.id))
      .innerJoin(drivers, eq(workOrders.driverId, drivers.id))
      .innerJoin(
        woListDestinationLocation,
        eq(workOrders.destinationLocationId, woListDestinationLocation.id),
      )
      .where(whereClause);

    return result?.total ?? 0;
  }

  const [result] = await client.select({ total: count() }).from(workOrders).where(whereClause);

  return result?.total ?? 0;
}
