import { apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";

export type SaleHaulageRow = {
  no: number;
  tanggal: string;
  nama_pelanggan: string;
  asal: string;
  tujuan: string;
  no_sj_bds: string;
  nopol: string;
  nama_material: string;
  qty_loading_ton: number | string | null;
  qty_loading_m3: number | string | null;
  qty_unloading_ton: number | string | null;
  qty_unloading_m3: number | string | null;
  selisih_load_unload_ton?: number | string | null;
  selisih_load_unload_m3?: number | string | null;
  selisih_ton?: number | string | null;
  selisih_m3?: number | string | null;
  qty_ton?: string;
  qty_m3?: string;
  harsat: string | null;
  dpp: string | null;
  ppn: string | null;
  total: string | null;
};

export type SaleHaulageTotals = {
  qty_loading_ton: number | string | null;
  qty_loading_m3: number | string | null;
  qty_unloading_ton: number | string | null;
  qty_unloading_m3: number | string | null;
  selisih_load_unload_ton?: number | string | null;
  selisih_load_unload_m3?: number | string | null;
  selisih_ton?: number | string | null;
  selisih_m3?: number | string | null;
  qty_ton?: string;
  qty_m3?: string;
  dpp: string | null;
  ppn: string | null;
  total: string | null;
};

export type SaleHaulageResponse = {
  success: boolean;
  data: SaleHaulageRow[];
  meta: { page: number; limit: number; total: number };
  totals: SaleHaulageTotals;
  visible_columns: string[];
};

export const saleHaulageApi = {
  async getReport(params: {
    date_from: string;
    date_to: string;
    customer_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    quantity_type?: "loading" | "unloading" | "all";
    sort?: string;
    order?: "asc" | "desc";
    page?: number;
  }): Promise<ApiResult<SaleHaulageResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.sort) searchParams.set("sort", params.sort);
    if (params.order) searchParams.set("order", params.order);
    if (params.quantity_type) searchParams.set("quantity_type", params.quantity_type);

    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));

    const res = await apiFetchText(`/reporting/sale-haulage?${searchParams.toString()}`);
    if (!res.ok) return res;

    try {
      const payload = JSON.parse(res.data);
      return { ok: true, data: payload };
    } catch {
      return {
        ok: false,
        error: { code: "MALFORMED_RESPONSE", message: "Respons server tidak valid" },
        status: 200,
      };
    }
  },

  async exportReport(params: {
    date_from: string;
    date_to: string;
    customer_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    quantity_type?: "loading" | "unloading" | "all";
  }): Promise<ApiResult<Blob>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.quantity_type) searchParams.set("quantity_type", params.quantity_type);
    params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));

    return apiFetchBlob(`/reporting/sale-haulage/export?${searchParams.toString()}`, {
      method: "GET",
    });
  },
};
