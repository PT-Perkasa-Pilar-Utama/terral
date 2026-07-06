import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export async function getWorkOrderForAllowance(id: string): Promise<ApiResult<WorkOrderDetail>> {
  return apiFetch<WorkOrderDetail>(`/work-orders/${id}`);
}

export async function submitAdditionalAllowance(
  id: string,
  amount: number,
): Promise<
  ApiResult<{
    id: string;
    additional_voucher_id: string;
    additional_travel_allowance_amount: number;
    total_travel_allowance_amount: number;
  }>
> {
  return apiFetch(`/work-orders/${id}/additional-travel-allowance`, {
    method: "POST",
    body: { amount },
  });
}
