import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";

export const readyListApi = {
  async getReady(
    page: number = 1,
    limit: number = 10,
    query?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ApiResult<WorkOrderListItem[]>> {
    const params = new URLSearchParams({
      status: "ready_to_process",
      page: String(page),
      limit: String(limit),
    });

    if (query) params.set("q", query);
    if (dateFrom) params.set("order_date_from", dateFrom);
    if (dateTo) params.set("order_date_to", dateTo);

    return apiFetch<WorkOrderListItem[]>(`/work-orders?${params.toString()}`);
  },
};
