import type { SQL } from "drizzle-orm";
import { eq, and, or, ilike, desc, asc, gte, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { workOrders, customers, vehicles, drivers, locations } from "@/db/schema";
import { tokenizeSearch } from "@/lib/utils";
import { buildScopedTokenSearch } from "@/lib/search-columns";
import type { WorkOrderSearchColumn } from "../list/list.schema";
import { WORK_ORDER_SEARCH_COLUMNS } from "../list/list.schema";

export const woListDestinationLocation = alias(locations, "wo_list_destination_location");

const UTC_DAY_START_SUFFIX = "T00:00:00.000Z";
const UTC_DAY_END_SUFFIX = "T23:59:59.999Z";

const WORK_ORDER_RELATION_SEARCH_COLUMNS = new Set<WorkOrderSearchColumn>([
  "customer_name",
  "plate_number",
  "driver_name",
  "destination_location",
]);

export type WorkOrderListFilterParams = {
  status?: "ongoing" | "ready_to_process" | "done" | undefined;
  q?: string | undefined;
  searchColumns?: WorkOrderSearchColumn[] | undefined;
  customer_id?: string | undefined;
  order_date_from?: string | undefined;
  order_date_to?: string | undefined;
  submitted_from?: string | undefined;
  submitted_to?: string | undefined;
  completed_from?: string | undefined;
  completed_to?: string | undefined;
};

export function isSortAllowedForStatus(sort: string | undefined, status?: string): boolean {
  if (!sort) return false;
  if (status === "ongoing") {
    return sort === "work_order_number" || sort === "order_date";
  }
  if (status === "ready_to_process") {
    return sort === "work_order_number" || sort === "order_date" || sort === "submitted_at";
  }
  return (
    sort === "work_order_number" ||
    sort === "order_date" ||
    sort === "submitted_at" ||
    sort === "completed_at"
  );
}

export function resolveWorkOrderPrimarySort(
  sort: string | undefined,
  order: "asc" | "desc" | undefined,
  status: string | undefined,
): SQL {
  const sortDirection = (order ?? "desc") === "asc" ? asc : desc;
  const effectiveSort = isSortAllowedForStatus(sort, status) ? sort : "created_at";

  if (effectiveSort === "work_order_number") {
    return sortDirection(workOrders.workOrderNumber);
  }
  if (effectiveSort === "order_date") {
    return sortDirection(workOrders.orderDate);
  }
  if (effectiveSort === "submitted_at") {
    return sortDirection(workOrders.submittedAt);
  }
  if (effectiveSort === "completed_at") {
    return sortDirection(workOrders.completedAt);
  }
  return sortDirection(workOrders.createdAt);
}

/**
 * Build the shared WHERE clause for `findWorkOrders` and `countWorkOrders`.
 * - Done tab: always restricted to the 4 `work_orders` columns (zero relation joins on count).
 * - Ongoing / Ready / unspecified: searches across joined relation columns, narrowed when
 *   `searchColumns` is provided.
 * - `submitted_at` / `completed_at` are `timestamptz` columns, so bounds use UTC day boundaries.
 */
export function buildWorkOrderListWhere(params: WorkOrderListFilterParams): {
  whereClause: SQL | undefined;
  needsRelationJoins: boolean;
} {
  const conditions: SQL[] = [];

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

  if (params.submitted_from) {
    conditions.push(
      gte(workOrders.submittedAt, new Date(`${params.submitted_from}${UTC_DAY_START_SUFFIX}`)),
    );
  }

  if (params.submitted_to) {
    conditions.push(
      lte(workOrders.submittedAt, new Date(`${params.submitted_to}${UTC_DAY_END_SUFFIX}`)),
    );
  }

  if (params.completed_from) {
    conditions.push(
      gte(workOrders.completedAt, new Date(`${params.completed_from}${UTC_DAY_START_SUFFIX}`)),
    );
  }

  if (params.completed_to) {
    conditions.push(
      lte(workOrders.completedAt, new Date(`${params.completed_to}${UTC_DAY_END_SUFFIX}`)),
    );
  }

  let needsRelationJoins = false;
  const tokens = tokenizeSearch(params.q ?? "");

  if (tokens.length > 0) {
    if (params.status === "done") {
      const doneTokenCond = and(
        ...tokens.map((t) =>
          or(
            ilike(workOrders.workOrderNumber, `%${t}%`),
            ilike(workOrders.displayNumber, `%${t}%`),
            ilike(workOrders.deliveryNoteNumber, `%${t}%`),
            ilike(workOrders.deliveryOrderNumber, `%${t}%`),
          ),
        ),
      );
      if (doneTokenCond) conditions.push(doneTokenCond);
    } else if (params.searchColumns && params.searchColumns.length > 0) {
      const scopedCond = buildScopedTokenSearch(
        params.q ?? "",
        {
          work_order_number: (t) => ilike(workOrders.workOrderNumber, `%${t}%`),
          delivery_note_number: (t) => ilike(workOrders.deliveryNoteNumber, `%${t}%`),
          customer_name: (t) => ilike(customers.name, `%${t}%`),
          plate_number: (t) => ilike(sql`replace(${vehicles.plateNumber}, ' ', '')`, `%${t}%`),
          driver_name: (t) => ilike(drivers.name, `%${t}%`),
          destination_location: (t) => ilike(woListDestinationLocation.name, `%${t}%`),
        },
        WORK_ORDER_SEARCH_COLUMNS,
        params.searchColumns,
      );
      if (scopedCond) {
        conditions.push(scopedCond);
        needsRelationJoins = params.searchColumns.some((col) =>
          WORK_ORDER_RELATION_SEARCH_COLUMNS.has(col),
        );
      }
    } else {
      const allColCond = and(
        ...tokens.map((t) =>
          or(
            ilike(workOrders.workOrderNumber, `%${t}%`),
            ilike(workOrders.displayNumber, `%${t}%`),
            ilike(workOrders.deliveryNoteNumber, `%${t}%`),
            ilike(workOrders.deliveryOrderNumber, `%${t}%`),
            ilike(customers.name, `%${t}%`),
            ilike(sql`replace(${vehicles.plateNumber}, ' ', '')`, `%${t}%`),
            ilike(drivers.name, `%${t}%`),
            ilike(woListDestinationLocation.name, `%${t}%`),
          ),
        ),
      );
      if (allColCond) {
        conditions.push(allColCond);
        needsRelationJoins = true;
      }
    }
  }

  return {
    whereClause: conditions.length > 0 ? and(...conditions) : undefined,
    needsRelationJoins,
  };
}
