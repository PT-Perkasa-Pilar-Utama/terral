import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export type GetWorkOrderForAllowanceResponse = {
  data: WorkOrderDetail;
};

// TODO(BE-S3-01): blocked on BE-S3-01 — backend is still the Sprint-0
// scaffold (hardcoded response, no amount validation, no
// PRIMARY_VOUCHER_NOT_REDEEMED / ADDITIONAL_VOUCHER_EXISTS checks). Re-test
// this flow once BE-S3-01 lands. Target contract: docs/api-specs/03-work-orders.md.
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
