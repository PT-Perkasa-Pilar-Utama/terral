import { apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
export type ReadyListMeta = {
  page: number;
  limit: number;
  total: number;
};
export type ReadyListResult = {
  items: WorkOrderListItem[];
  meta: ReadyListMeta;
};

export const readyListApi = {
  async getReady(
    page: number = 1,
    limit: number = 10,
    query?: string,
    dateFrom?: string,
    dateTo?: string,
    sort?: string,
    order?: "asc" | "desc",
    searchColumns?: readonly string[],
    submittedFrom?: string,
    submittedTo?: string,
  ): Promise<ApiResult<ReadyListResult>> {
    const params = new URLSearchParams({
      status: "ready_to_process",
      page: String(page),
      limit: String(limit),
    });

    if (query) params.set("q", query);
    if (dateFrom) params.set("order_date_from", dateFrom);
    if (dateTo) params.set("order_date_to", dateTo);
    if (submittedFrom) params.set("submitted_from", submittedFrom);
    if (submittedTo) params.set("submitted_to", submittedTo);
    if (sort && order) {
      params.set("sort", sort);
      params.set("order", order);
    }
    if (query && searchColumns) {
      for (const column of searchColumns) params.append("searchColumns", column);
    }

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
            meta: payload.meta as ReadyListMeta,
          },
        };
      }
    } catch {}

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
