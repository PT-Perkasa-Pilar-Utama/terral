import type { ReportType } from "./reporting.schema";

// Entity filters as the request schemas parse them. `undefined` means the
// filter does not narrow the report.
export type EntityFilterValues = {
  supplier_id?: string[] | undefined;
  customer_id?: string[] | undefined;
  driver_id?: string[] | undefined;
  origin_id?: string[] | undefined;
  destination_id?: string[] | undefined;
  vehicle_category_id?: string[] | undefined;
  material_id?: string[] | undefined;
};

// An empty selection is the same as no selection.
function honored(ids: string[] | undefined): string[] | undefined {
  return ids && ids.length > 0 ? ids : undefined;
}

// Cascading filters: a child filter narrows the report only while its parent
// is set (docs/api-specs/08-reporting.md). Rows, header and hidden columns all
// read the result, so they cannot disagree about what was applied.

export function purchaseHaulageCascade(filters: EntityFilterValues): EntityFilterValues {
  const supplier = honored(filters.supplier_id);
  const origin = supplier ? honored(filters.origin_id) : undefined;
  const destination = origin ? honored(filters.destination_id) : undefined;
  const vehicleCategory = destination ? honored(filters.vehicle_category_id) : undefined;
  return {
    supplier_id: supplier,
    origin_id: origin,
    destination_id: destination,
    vehicle_category_id: vehicleCategory,
  };
}

export function saleHaulageCascade(filters: EntityFilterValues): EntityFilterValues {
  const customer = honored(filters.customer_id);
  const origin = customer ? honored(filters.origin_id) : undefined;
  const destination = origin ? honored(filters.destination_id) : undefined;
  const vehicleCategory = destination ? honored(filters.vehicle_category_id) : undefined;
  return {
    customer_id: customer,
    origin_id: origin,
    destination_id: destination,
    vehicle_category_id: vehicleCategory,
  };
}

export function saleMaterialCascade(filters: EntityFilterValues): EntityFilterValues {
  const customer = honored(filters.customer_id);
  return {
    customer_id: customer,
    vehicle_category_id: customer ? honored(filters.vehicle_category_id) : undefined,
    material_id: customer ? honored(filters.material_id) : undefined,
  };
}

export function purchaseMaterialCascade(filters: EntityFilterValues): EntityFilterValues {
  const origin = honored(filters.origin_id);
  return {
    origin_id: origin,
    material_id: origin ? honored(filters.material_id) : undefined,
  };
}

export function travelAllowanceCascade(filters: EntityFilterValues): EntityFilterValues {
  const driver = honored(filters.driver_id);
  const origin = driver ? honored(filters.origin_id) : undefined;
  const destination = origin ? honored(filters.destination_id) : undefined;
  return {
    driver_id: driver,
    origin_id: origin,
    destination_id: destination,
    vehicle_category_id: driver ? honored(filters.vehicle_category_id) : undefined,
  };
}

export function cascadeEntityFilters(
  report: ReportType,
  filters: EntityFilterValues,
): EntityFilterValues {
  switch (report) {
    case "purchase-haulage":
      return purchaseHaulageCascade(filters);
    case "purchase-material":
      return purchaseMaterialCascade(filters);
    case "sale-material":
      return saleMaterialCascade(filters);
    case "sale-haulage":
      return saleHaulageCascade(filters);
    case "travel-allowance":
      return travelAllowanceCascade(filters);
  }
}
