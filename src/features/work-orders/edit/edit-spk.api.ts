import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail, WorkOrderPatch } from "@/modules/work-orders/work-orders.schema";
import type { UpdateWorkOrderResponse } from "@/modules/work-orders/update/update.schema";
import type { CheckDuplicateResponse } from "@/modules/work-orders/check-duplicate/check-duplicate.schema";

export const editSpkApi = {
  async getDetail(id: string): Promise<ApiResult<WorkOrderDetail>> {
    return apiFetch<WorkOrderDetail>(`/work-orders/${id}`);
  },

  async updateWorkOrder(
    id: string,
    patch: WorkOrderPatch,
  ): Promise<ApiResult<UpdateWorkOrderResponse["data"]>> {
    return apiFetch<UpdateWorkOrderResponse["data"]>(`/work-orders/${id}`, {
      method: "PATCH",
      body: patch,
    });
  },

  async lookupTravelAllowance(
    originId: string,
    destinationId: string,
  ): Promise<ApiResult<{ amount: number; currency: string }>> {
    const params = new URLSearchParams({
      origin_location_id: originId,
      destination_location_id: destinationId,
    });
    return apiFetch<{ amount: number; currency: string }>(
      `/master-data/travel-allowance-rates/lookup?${params.toString()}`,
    );
  },

  async checkDuplicate(
    deliveryNote: string,
    deliveryOrder?: string | null,
  ): Promise<ApiResult<CheckDuplicateResponse["data"]>> {
    return apiFetch<CheckDuplicateResponse["data"]>("/work-orders/check-duplicate", {
      method: "POST",
      body: {
        delivery_note_number: deliveryNote,
        delivery_order_number: deliveryOrder || null,
      },
    });
  },
};
