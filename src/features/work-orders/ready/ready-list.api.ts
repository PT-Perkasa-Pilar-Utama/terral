import { apiFetch, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import type { VoucherReprintResponse } from "@/modules/documents/voucher-reprint/voucher-reprint.schema";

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
  ): Promise<ApiResult<ReadyListResult>> {
    const params = new URLSearchParams({
      status: "ready_to_process",
      page: String(page),
      limit: String(limit),
    });

    if (query) params.set("q", query);
    if (dateFrom) params.set("order_date_from", dateFrom);
    if (dateTo) params.set("order_date_to", dateTo);

    const res = await apiFetchText(`/work-orders?${params.toString()}`);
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

  async reprintPrimaryVoucher(
    voucherId: string,
  ): Promise<ApiResult<VoucherReprintResponse["data"]>> {
    return apiFetch<VoucherReprintResponse["data"]>(`/documents/vouchers/${voucherId}/reprint`, {
      method: "POST",
    });
  },
};
