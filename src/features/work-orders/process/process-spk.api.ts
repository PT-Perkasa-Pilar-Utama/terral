import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";
import type {
  ProcessWorkOrderRequest,
  ProcessWorkOrderResponse,
} from "@/modules/work-orders/process/process.schema";

export const processSpkApi = {
  async getDetail(id: string): Promise<ApiResult<WorkOrderDetail>> {
    return apiFetch<WorkOrderDetail>(`/work-orders/${id}`);
  },

  async processSubmit(
    id: string,
    payload: ProcessWorkOrderRequest,
  ): Promise<ApiResult<ProcessWorkOrderResponse["data"]>> {
    return apiFetch<ProcessWorkOrderResponse["data"]>(`/work-orders/${id}/process`, {
      method: "PATCH",
      body: payload,
    });
  },
};
