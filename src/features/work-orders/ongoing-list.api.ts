import { apiFetch } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";

export type WorkOrderListItem = {
  id: string;
  work_order_number: string;
  display_number: string | null;
  delivery_note_number: string;
  delivery_order_number: string | null;
  customer: { id: string; code: string; name: string };
  order_type: "trucking_material" | "trucking_only";
  order_date: string;
  completion_date: string | null;
  plate_number: string;
  status: "ongoing" | "ready_to_process" | "done";
  travel_allowance_amount: number;
  additional_travel_allowance_amount: number;
  primary_voucher_status: string | null;
  additional_voucher_status: string | null;
  primary_voucher_id?: string | null;
  additional_voucher_id?: string | null;
  created_at: string;
  updated_at: string | null;
};

export type ReprintVoucherResponse = {
  voucher_id: string;
  status: string;
  reprint_count: number;
  print_url: string;
};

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

  async reprintPrimaryVoucher(voucherId: string): Promise<ApiResult<ReprintVoucherResponse>> {
    return apiFetch<ReprintVoucherResponse>(`/documents/vouchers/${voucherId}/reprint`, {
      method: "POST",
    });
  },

  async reprintAdditionalVoucher(voucherId: string): Promise<ApiResult<ReprintVoucherResponse>> {
    return apiFetch<ReprintVoucherResponse>(`/documents/additional-vouchers/${voucherId}/reprint`, {
      method: "POST",
    });
  },
};
