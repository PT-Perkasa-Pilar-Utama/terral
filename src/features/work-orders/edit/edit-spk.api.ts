import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail, WorkOrderPatch } from "@/modules/work-orders/work-orders.schema";
import type { UpdateWorkOrderResponse } from "@/modules/work-orders/update/update.schema";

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
    vehicleId: string,
  ): Promise<ApiResult<{ amount: number; currency: string }>> {
    const params = new URLSearchParams({
      origin_location_id: originId,
      destination_location_id: destinationId,
      vehicle_id: vehicleId,
    });
    return apiFetch<{ amount: number; currency: string }>(
      `/master-data/travel-allowance-rates/lookup?${params.toString()}`,
    );
  },
};
