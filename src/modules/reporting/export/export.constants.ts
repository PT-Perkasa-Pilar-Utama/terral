import { REPORT_TYPES } from "../reporting.schema";
import type { ReportType } from "../reporting.schema";
import type { EntityNameKind } from "../reporting-repository-impl/entity-names.queries";

export { REPORT_TYPES };
export type { ReportType };

const REPORT_PAGE_NAMES: Record<ReportType, string> = {
  "purchase-haulage": "Pembelian_Jasa_Angkut_Kendaraan_Eksternal",
  "purchase-material": "Pembelian_Material",
  "sale-material": "Penjualan_Material",
  "sale-haulage": "Penjualan_Jasa_Angkut",
  "travel-allowance": "Uang_Jalan",
};

export const EXPORT_RATE_LIMIT_MAX = 5;
export const EXPORT_RATE_LIMIT_WINDOW_SECONDS = 60;

export const QUANTITY_TYPE_LABELS: Record<"loading" | "unloading" | "all", string> = {
  loading: "QTY LOADING",
  unloading: "QTY UNLOADING",
  all: "QTY LOADING / QTY UNLOADING / SEMUA JENIS",
};

type EntityFilterKey =
  | "supplier_id"
  | "customer_id"
  | "driver_id"
  | "origin_id"
  | "destination_id"
  | "vehicle_category_id"
  | "material_id";

// `allValue` is the text shown when the filter has no selection, mirroring
// the client template ("BEBERAPA / SEMUA PEMASOK", "BEBERAPA / SEMUA ASAL", ...).
type FilterDef =
  | { kind: "date"; label: string }
  | { kind: "quantity_type"; label: string }
  | {
      kind: "entity";
      key: EntityFilterKey;
      label: string;
      entityType: EntityNameKind;
      allValue: string;
    };

const DATE_FILTER: FilterDef = { kind: "date", label: "Tanggal" };

function entityFilter(
  key: EntityFilterKey,
  label: string,
  entityType: EntityNameKind,
  allValue: string,
): FilterDef {
  return { kind: "entity", key, label, entityType, allValue };
}

const ORIGIN_FILTER = entityFilter("origin_id", "Lokasi Asal", "origin", "BEBERAPA / SEMUA ASAL");
const DESTINATION_FILTER = entityFilter(
  "destination_id",
  "Lokasi Tujuan",
  "destination",
  "BEBERAPA / SEMUA TUJUAN",
);
const VEHICLE_CATEGORY_FILTER = entityFilter(
  "vehicle_category_id",
  "Jenis Kendaraan",
  "vehicle_category",
  "BEBERAPA / SEMUA JENIS",
);
const MATERIAL_FILTER = entityFilter(
  "material_id",
  "Nama Material",
  "material",
  "BEBERAPA / SEMUA MATERIAL",
);
const CUSTOMER_FILTER = entityFilter(
  "customer_id",
  "Nama Pelanggan",
  "customer",
  "BEBERAPA / SEMUA PELANGGAN",
);

// Filter rows in the order the client template lists them per sheet.
export const REPORT_FILTER_DEFS: Record<ReportType, FilterDef[]> = {
  "purchase-haulage": [
    DATE_FILTER,
    entityFilter("supplier_id", "Nama Pemasok", "supplier", "BEBERAPA / SEMUA PEMASOK"),
    ORIGIN_FILTER,
    DESTINATION_FILTER,
    VEHICLE_CATEGORY_FILTER,
  ],
  "purchase-material": [
    DATE_FILTER,
    entityFilter("origin_id", "Nama Pemasok", "origin", "BEBERAPA / SEMUA PEMASOK"),
    MATERIAL_FILTER,
  ],
  "sale-material": [DATE_FILTER, CUSTOMER_FILTER, MATERIAL_FILTER, VEHICLE_CATEGORY_FILTER],
  "sale-haulage": [
    DATE_FILTER,
    CUSTOMER_FILTER,
    ORIGIN_FILTER,
    DESTINATION_FILTER,
    VEHICLE_CATEGORY_FILTER,
    { kind: "quantity_type", label: "Jenis Kuantitas" },
  ],
  "travel-allowance": [
    DATE_FILTER,
    entityFilter("driver_id", "Nama Sopir", "driver", "BEBERAPA / SEMUA SOPIR"),
    VEHICLE_CATEGORY_FILTER,
    ORIGIN_FILTER,
    DESTINATION_FILTER,
  ],
};

/**
 * Returns the attachment filename in Asia/Jakarta timezone.
 * Format: Rekapitulasi_<Page>_<YYYYMMDD>_<HHMM>.xlsx
 */
export function getReportExportFilename(report: ReportType, date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const part of parts) {
    partMap[part.type] = part.value;
  }

  const yyyymmdd = `${partMap.year}${partMap.month}${partMap.day}`;
  const hhmm = `${partMap.hour}${partMap.minute}`;
  const pageName = REPORT_PAGE_NAMES[report];

  return `Rekapitulasi_${pageName}_${yyyymmdd}_${hhmm}.xlsx`;
}
