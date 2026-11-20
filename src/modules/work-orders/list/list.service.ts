import { findWorkOrders, countWorkOrders } from "../work-orders.repository";
import type { WorkOrderListQuery, WorkOrderListResponse } from "./list.schema";
import { workOrderListItemSchema } from "../work-orders.schema";
import { stripDeletedSuffix } from "@/lib/utils";

function combineDateAndTime(dateStr: string, timeSource: Date): string {
  const parts = dateStr.split("-");
  const year = parseInt(parts[0] ?? "1970", 10);
  const month = parseInt(parts[1] ?? "01", 10) - 1;
  const day = parseInt(parts[2] ?? "01", 10);

  const d = new Date(
    year,
    month,
    day,
    timeSource.getHours(),
    timeSource.getMinutes(),
    timeSource.getSeconds(),
    timeSource.getMilliseconds(),
  );
  return d.toISOString();
}

/**
 * Fetch and list work orders with paginated, sorted, and filtered results.
 */
export async function listService(query: WorkOrderListQuery): Promise<WorkOrderListResponse> {
  const [rows, total] = await Promise.all([findWorkOrders(query), countWorkOrders(query)]);

  const data = rows.map((row) => {
    const timeSource = row.order_date_set_at ?? row.created_at ?? new Date();
    const formattedOrderDate = row.order_date ? combineDateAndTime(row.order_date, timeSource) : "";

    const rawItem = {
      id: row.id ?? "",
      work_order_number: row.work_order_number ?? "",
      display_number: row.display_number,
      delivery_note_number: row.delivery_note_number ?? "",
      delivery_order_number: row.delivery_order_number,
      customer: {
        id: row.customer?.id ?? "",
        code: (row.customer?.code ? stripDeletedSuffix(row.customer.code) : null) ?? "",
        name: row.customer?.name ?? "",
      },
      driver: {
        id: row.driver?.id ?? "",
        name: (row.driver?.name ? stripDeletedSuffix(row.driver.name) : null) ?? "",
      },
      destination_location: {
        id: row.destination_location?.id ?? "",
        name:
          (row.destination_location?.name
            ? stripDeletedSuffix(row.destination_location.name)
            : null) ?? "",
      },
      vehicle_type: row.vehicle_type ?? "",
      order_date: formattedOrderDate,
      material:
        row.material && row.material.id
          ? {
              id: row.material.id,
              name: row.material.name ?? "",
            }
          : null,
      plate_number: (row.plate_number ? stripDeletedSuffix(row.plate_number) : null) ?? "",
      status: row.status ?? "",
      travel_allowance_amount: row.travel_allowance_amount
        ? Math.round(parseFloat(row.travel_allowance_amount))
        : 0,
      additional_travel_allowance_amount: row.additional_travel_allowance_amount
        ? Math.round(parseFloat(row.additional_travel_allowance_amount))
        : 0,
      primary_voucher_status: row.primary_voucher_status,
      additional_voucher_status: row.additional_voucher_status,
      primary_voucher_id: row.primary_voucher_id,
      additional_voucher_id: row.additional_voucher_id,
      created_at: (row.created_at ?? new Date()).toISOString(),
      updated_at: row.updated_at ? row.updated_at.toISOString() : null,
      submitted_at: row.submitted_at ? row.submitted_at.toISOString() : null,
      completed_at: row.completed_at ? row.completed_at.toISOString() : null,
    };

    return workOrderListItemSchema.parse(rawItem);
  });

  return {
    success: true,
    data,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
    },
  };
}
