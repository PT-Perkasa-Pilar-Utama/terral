import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export type GetWorkOrderForAllowanceResponse = {
  data: WorkOrderDetail;
};

export type SubmitAdditionalAllowanceResponse = {
  data: {
    id: string;
    additional_voucher_id: string;
    additional_travel_allowance_amount: number;
    total_travel_allowance_amount: number;
  };
};

export async function getWorkOrderForAllowance(
  id: string,
): Promise<ApiResult<GetWorkOrderForAllowanceResponse>> {
  return apiFetch(`/work-orders/${id}`);
}

export async function submitAdditionalAllowance(
  id: string,
  amount: number,
): Promise<ApiResult<SubmitAdditionalAllowanceResponse>> {
  return apiFetch(`/work-orders/${id}/additional-travel-allowance`, {
    method: "POST",
    body: { amount },
  });
}
