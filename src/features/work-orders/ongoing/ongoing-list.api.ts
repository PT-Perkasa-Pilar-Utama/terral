import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import type { VoucherReprintResponse } from "@/modules/documents/voucher-reprint/voucher-reprint.schema";
import type { SubmitWorkOrderResponse } from "@/modules/work-orders/submit/submit.schema";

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
  ): Promise<ApiResult<OngoingListResult>> {
    const params = new URLSearchParams({
      status: "ongoing",
      page: String(page),
      limit: String(limit),
    });

    if (query) params.set("q", query);
    if (dateFrom) params.set("order_date_from", dateFrom);
    if (dateTo) params.set("order_date_to", dateTo);

    const res = await apiFetch<WorkOrderListItem[]>(`/work-orders?${params.toString()}`);
    if (!res.ok) return res;

    const fallbackMeta: OngoingListMeta = { page, limit, total: res.data.length };

    return {
      ok: true,
      data: { items: res.data, meta: fallbackMeta },
    };
  },

  async submitWorkOrder(id: string): Promise<ApiResult<SubmitWorkOrderResponse["data"]>> {
    return apiFetch<SubmitWorkOrderResponse["data"]>(`/work-orders/${id}/submit`, {
      method: "POST",
    });
  },

  async reprintPrimaryVoucher(
    voucherId: string,
  ): Promise<ApiResult<VoucherReprintResponse["data"]>> {
    return apiFetch<VoucherReprintResponse["data"]>(`/documents/vouchers/${voucherId}/reprint`, {
      method: "POST",
    });
  },

  async reprintAdditionalVoucher(
    voucherId: string,
  ): Promise<ApiResult<VoucherReprintResponse["data"]>> {
    return apiFetch<VoucherReprintResponse["data"]>(
      `/documents/additional-vouchers/${voucherId}/reprint`,
      {
        method: "POST",
      },
    );
  },
};
