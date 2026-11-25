import { apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";

export type DoneListMeta = {
  page: number;
  limit: number;
  total: number;
};

export type DoneListResult = {
  items: WorkOrderListItem[];
  meta: DoneListMeta;
};

export const doneListApi = {
  async getDone(
    page: number = 1,
    limit: number = 10,
    query?: string,
    dateFrom?: string,
    dateTo?: string,
    customerId?: string,
    sort?: string,
    order?: "asc" | "desc",
    submittedFrom?: string,
    submittedTo?: string,
    completedFrom?: string,
    completedTo?: string,
  ): Promise<ApiResult<DoneListResult>> {
    const params = new URLSearchParams({
      status: "done",
      page: String(page),
      limit: String(limit),
    });

    if (query) params.set("q", query);
    if (dateFrom) params.set("order_date_from", dateFrom);
    if (dateTo) params.set("order_date_to", dateTo);
    if (sort && order) {
      params.set("sort", sort);
      params.set("order", order);
    }
    if (customerId) params.set("customer_id", customerId);
    if (submittedFrom) params.set("submitted_from", submittedFrom);
    if (submittedTo) params.set("submitted_to", submittedTo);
    if (completedFrom) params.set("completed_from", completedFrom);
    if (completedTo) params.set("completed_to", completedTo);

    const res = await apiFetchText(`/work-orders?${params.toString()}&t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      if (payload.success) {
        return {
          ok: true,
          data: {
            items: payload.data as WorkOrderListItem[],
            meta: payload.meta as DoneListMeta,
          },
        };
      }
    } catch {
      // Fallback
    }

    return {
      ok: false,
      error: {
        code: "MALFORMED_RESPONSE",
        message: "Respons server tidak valid",
      },
      status: 200,
    };
  },
};
