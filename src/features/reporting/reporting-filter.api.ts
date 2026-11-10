import { apiFetch } from "@/lib/api-client";
import type { FilterOption } from "./components/cascading-multi-select";
import type { ReportType } from "@/modules/reporting/reporting.schema";
import type { FilterType } from "@/modules/reporting/filter-options/filter-options.schema";

export type FilterOptionsParams = {
  report: ReportType;
  filter: FilterType;
  date_from: string;
  date_to: string;
  supplier_id?: string[];
  customer_id?: string[];
  origin_id?: string[];
  destination_id?: string[];
  vehicle_category_id?: string[];
  driver_id?: string[];
  material_id?: string[];
  q?: string;
};

export async function getFilterOptions(params: FilterOptionsParams): Promise<FilterOption[]> {
  const searchParams = new URLSearchParams({
    date_from: params.date_from,
    date_to: params.date_to,
  });

  if (params.q) searchParams.set("q", params.q);
  params.supplier_id?.forEach((id) => searchParams.append("supplier_id", id));
  params.customer_id?.forEach((id) => searchParams.append("customer_id", id));
  params.origin_id?.forEach((id) => searchParams.append("origin_id", id));
  params.destination_id?.forEach((id) => searchParams.append("destination_id", id));
  params.vehicle_category_id?.forEach((id) => searchParams.append("vehicle_category_id", id));
  params.driver_id?.forEach((id) => searchParams.append("driver_id", id));
  params.material_id?.forEach((id) => searchParams.append("material_id", id));

  const res = await apiFetch<FilterOption[]>(
    `/reporting/${params.report}/filter-options?filter=${params.filter}&${searchParams.toString()}`,
    { method: "GET" },
  );

  return res.ok && Array.isArray(res.data) ? res.data : [];
}
