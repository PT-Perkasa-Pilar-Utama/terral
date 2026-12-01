import { apiFetch, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import type { SubmitWorkOrderResponse } from "@/modules/work-orders/submit/submit.schema";
import type { VoucherReprintResponse } from "@/modules/documents/voucher-reprint/voucher-reprint.schema";
import type { AdditionalVoucherReprintResponse } from "@/modules/documents/additional-voucher-reprint/additional-voucher-reprint.schema";

export type OngoingListMeta = {
  page: number;
  limit: number;
  total: number;
};

export type OngoingListResult = {
  items: WorkOrderListItem[];
  meta: OngoingListMeta;
};

export const ongoingListApi = {
  async getOngoing(
    page: number = 1,
    limit: number = 10,
    query?: string,
    dateFrom?: string,
    dateTo?: string,
    sort?: string,
    order?: "asc" | "desc",
    searchColumns?: readonly string[],
  ): Promise<ApiResult<OngoingListResult>> {
    const params = new URLSearchParams({
      status: "ongoing",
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
            meta: payload.meta as OngoingListMeta,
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

  async submitWorkOrder(id: string): Promise<ApiResult<SubmitWorkOrderResponse["data"]>> {
    return apiFetch<SubmitWorkOrderResponse["data"]>(`/work-orders/${id}/submit`, {
      method: "POST",
    });
  },

  async reprintPrimaryVoucher(id: string): Promise<ApiResult<VoucherReprintResponse["data"]>> {
    return apiFetch<VoucherReprintResponse["data"]>(`/documents/vouchers/${id}/reprint`, {
      method: "POST",
    });
  },

  async reprintAdditionalVoucher(
    id: string,
  ): Promise<ApiResult<AdditionalVoucherReprintResponse["data"]>> {
    return apiFetch<AdditionalVoucherReprintResponse["data"]>(
      `/documents/additional-vouchers/${id}/reprint`,
      {
        method: "POST",
      },
    );
  },
};
