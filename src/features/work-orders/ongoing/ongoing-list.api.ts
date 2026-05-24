import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";
import type { WorkOrderListItem } from "@/modules/work-orders/work-orders.schema";
import type { VoucherReprintResponse } from "@/modules/documents/voucher-reprint/voucher-reprint.schema";

export const ongoingListApi = {
  async getOngoing(
    page: number = 1,
    limit: number = 10,
    query?: string,
    dateFrom?: string,
    dateTo?: string,
  ): Promise<ApiResult<WorkOrderListItem[]>> {
    const params = new URLSearchParams({
      status: "ongoing",
      page: String(page),
      limit: String(limit),
    });

    if (query) params.set("q", query);
    if (dateFrom) params.set("order_date_from", dateFrom);
    if (dateTo) params.set("order_date_to", dateTo);

    return apiFetch<WorkOrderListItem[]>(`/work-orders?${params.toString()}`);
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
