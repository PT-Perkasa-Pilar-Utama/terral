import { REPORT_TYPES } from "../reporting.schema";
import type { ReportType } from "../reporting.schema";

export { REPORT_TYPES };
export type { ReportType };

export const REPORT_PAGE_NAMES: Record<ReportType, string> = {
  "purchase-haulage": "Pembelian_Jasa_Angkut_Kendaraan_Eksternal",
  "purchase-material": "Pembelian_Material",
  "sale-material": "Penjualan_Material",
  "sale-haulage": "Penjualan_Jasa_Angkut",
  "travel-allowance": "Uang_Jalan",
};

export const REPORT_TITLES: Record<ReportType, string> = {
  "purchase-haulage": "REKAPITULASI PEMBELIAN JASA ANGKUT KENDARAAN EKSTERNAL",
  "purchase-material": "REKAPITULASI PEMBELIAN MATERIAL",
  "sale-material": "REKAPITULASI PENJUALAN MATERIAL",
  "sale-haulage": "REKAPITULASI PENJUALAN JASA ANGKUT",
  "travel-allowance": "REKAPITULASI UANG JALAN",
};

export const REPORT_COLUMN_HEADER_LABELS: Record<string, string> = {
  no: "NO",
  tanggal: "TANGGAL",
  nama_pemasok: "NAMA PEMASOK",
  nama_pelanggan: "NAMA PELANGGAN",
  nama_sopir: "NAMA SOPIR",
  asal: "ASAL",
  tujuan: "TUJUAN",
  no_do_bds: "NO. DO BDS",
  no_sj_bds: "NO. S/J BDS",
  nopol: "NOPOL",
  jenis_kendaraan: "JENIS KENDARAAN",
  nama_material: "NAMA MATERIAL",
  qty_ton: "QTY (TON)",
  qty_m3: "QTY (M3)",
  qty_loading_ton: "QTY LOADING (TON)",
  qty_loading_m3: "QTY LOADING (M3)",
  qty_unloading_ton: "QTY UNLOADING (TON)",
  qty_unloading_m3: "QTY UNLOADING (M3)",
  selisih_ton: "SELISIH (TON)",
  selisih_m3: "SELISIH (M3)",
  harsat: "HARSAT",
  dpp: "DPP",
  ppn: "PPN",
  total: "TOTAL",
  uang_jalan: "UANG JALAN",
};

export const QUANTITY_TYPE_LABELS: Record<string, string> = {
  loading: "QTY LOADING",
  unloading: "QTY UNLOADING",
  all: "Semua",
};

export type FilterEntityKey =
  | "supplier"
  | "customer"
  | "driver"
  | "origin"
  | "destination"
  | "vehicle_category"
  | "material";

export type FilterDef = {
  key: string;
  label: string;
  entityType?: FilterEntityKey | undefined;
};

export const REPORT_FILTER_DEFS: Record<ReportType, FilterDef[]> = {
  "purchase-haulage": [
    { key: "date", label: "Tanggal" },
    { key: "supplier_id", label: "Nama Pemasok", entityType: "supplier" },
    { key: "origin_id", label: "Lokasi Asal", entityType: "origin" },
    { key: "destination_id", label: "Lokasi Tujuan", entityType: "destination" },
    { key: "vehicle_category_id", label: "Jenis Kendaraan", entityType: "vehicle_category" },
  ],
  "purchase-material": [
    { key: "date", label: "Tanggal" },
    { key: "origin_id", label: "Nama Pemasok", entityType: "origin" },
    { key: "material_id", label: "Nama Material", entityType: "material" },
  ],
  "sale-material": [
    { key: "date", label: "Tanggal" },
    { key: "customer_id", label: "Nama Pelanggan", entityType: "customer" },
    { key: "vehicle_category_id", label: "Jenis Kendaraan", entityType: "vehicle_category" },
    { key: "material_id", label: "Nama Material", entityType: "material" },
  ],
  "sale-haulage": [
    { key: "date", label: "Tanggal" },
    { key: "customer_id", label: "Nama Pelanggan", entityType: "customer" },
    { key: "origin_id", label: "Lokasi Asal", entityType: "origin" },
    { key: "destination_id", label: "Lokasi Tujuan", entityType: "destination" },
    { key: "vehicle_category_id", label: "Jenis Kendaraan", entityType: "vehicle_category" },
    { key: "quantity_type", label: "Jenis Kuantitas" },
  ],
  "travel-allowance": [
    { key: "date", label: "Tanggal" },
    { key: "driver_id", label: "Nama Sopir", entityType: "driver" },
    { key: "vehicle_category_id", label: "Jenis Kendaraan", entityType: "vehicle_category" },
    { key: "origin_id", label: "Lokasi Asal", entityType: "origin" },
    { key: "destination_id", label: "Lokasi Tujuan", entityType: "destination" },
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
