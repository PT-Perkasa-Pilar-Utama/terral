import { apiFetchBlob, apiFetchText } from "@/lib/api-client";
import type { ApiResult } from "@/lib/api-client";

export type TravelAllowanceRow = {
  no: number;
  tanggal: string;
  nama_sopir: string;
  nopol: string;
  jenis_kendaraan?: string;
  kategori_kendaraan?: string;
  no_sj_bds: string;
  nama_material: string;
  asal: string;
  tujuan: string;
  uang_jalan?: string | number | null;
  nominal?: string | number | null;
  keterangan?: string;
};

export type TravelAllowanceTotals = {
  uang_jalan?: string | number | null;
  nominal?: string | number | null;
};

export type TravelAllowanceResponse = {
  success: boolean;
  data: TravelAllowanceRow[];
  meta: { page: number; limit: number; total: number };
  totals: TravelAllowanceTotals;
  visible_columns: string[];
};

export const travelAllowanceApi = {
  async getReport(params: {
    date_from: string;
    date_to: string;
    driver_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
    sort?: string;
    order?: "asc" | "desc";
    page?: number;
  }): Promise<ApiResult<TravelAllowanceResponse>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    if (params.page) searchParams.set("page", String(params.page));
    if (params.sort) searchParams.set("sort", params.sort);
    if (params.order) searchParams.set("order", params.order);

    params.driver_id?.forEach((id) => searchParams.append("driver_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));

    const res = await apiFetchText(`/reporting/travel-allowance?${searchParams.toString()}`);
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
    driver_id?: string[];
    origin_id?: string[];
    destination_id?: string[];
    vehicle_category_id?: string[];
  }): Promise<ApiResult<Blob>> {
    const searchParams = new URLSearchParams();
    searchParams.set("date_from", params.date_from);
    searchParams.set("date_to", params.date_to);
    params.driver_id?.forEach((id) => searchParams.append("driver_id", id));
    params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
    params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
    params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));

    return apiFetchBlob(`/reporting/travel-allowance/export?${searchParams.toString()}`, {
      method: "GET",
    });
  },
};
