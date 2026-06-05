import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderDetail } from "@/modules/work-orders/work-orders.schema";

export const detailSpkApi = {
  async getDetail(id: string): Promise<ApiResult<WorkOrderDetail>> {
    return apiFetch<WorkOrderDetail>(`/work-orders/${id}`);
  },
};
