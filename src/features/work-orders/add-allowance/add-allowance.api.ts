import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export type GetWorkOrderForAllowanceResponse = {
  data: WorkOrderDetail;
};

// NOTE: this type models the TARGET contract documented in
// docs/api-specs/03-work-orders.md, not what the current scaffold
// (additional-travel-allowance.schema.ts) actually returns. The live
// scaffold today responds with a nested `{ voucher: { id, type, status,
// amount } }` shape where `amount` / `total_travel_allowance` are numeric
// strings (e.g. "100000.00"), not flat number fields. Nothing in this
// module currently reads these fields, so the mismatch is harmless for now
// — but update this type (and how amounts are parsed/displayed) once the
// backend replaces the scaffold to match the documented contract, and
// confirm with backend whether the final amounts will be numbers or
// numeric strings.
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
