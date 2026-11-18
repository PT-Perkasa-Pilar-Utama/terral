import { findWorkOrders, countWorkOrders } from "../work-orders.repository";
import type { WorkOrderListQuery, WorkOrderListResponse } from "./list.schema";
import { workOrderListItemSchema } from "../work-orders.schema";
import { stripDeletedSuffix } from "@/lib/utils";

/**
 * Fetch and list work orders with paginated, sorted, and filtered results.
 */
export async function listService(query: WorkOrderListQuery): Promise<WorkOrderListResponse> {
  const [rows, total] = await Promise.all([findWorkOrders(query), countWorkOrders(query)]);

  const data = rows.map((row) => {
    const rawItem = {
      id: row.id ?? "",
      work_order_number: row.work_order_number ?? "",
      display_number: row.display_number,
      delivery_note_number: row.delivery_note_number ?? "",
      delivery_order_number: row.delivery_order_number,
      customer: {
        id: row.customer?.id ?? "",
        code: stripDeletedSuffix(row.customer?.code) ?? "",
        name: row.customer?.name ?? "",
      },
      order_type: row.order_type ?? "",
      vehicle_type: row.vehicle_type ?? "",
      order_date: row.order_date ?? "",
      material:
        row.material && row.material.id
          ? {
              id: row.material.id,
              name: row.material.name ?? "",
            }
          : null,
      plate_number: stripDeletedSuffix(row.plate_number) ?? "",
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
