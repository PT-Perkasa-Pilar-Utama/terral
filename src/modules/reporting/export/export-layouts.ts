import type { ReportType } from "./export.constants";
import { NUM_FMT } from "./export-styles";
import {
  amount,
  dateColumn,
  groupedQuantity,
  noColumn,
  numberColumn,
  quantity,
  textColumn,
  unitPrice,
} from "./export-layout-columns";
import type { ReportLayout } from "./export-layout-columns";
import {
  PURCHASE_HAULAGE_WIDTHS,
  PURCHASE_MATERIAL_WIDTHS,
  SALE_HAULAGE_WIDTHS,
  SALE_MATERIAL_WIDTHS,
  TRAVEL_ALLOWANCE_WIDTHS,
} from "./export-layout-widths";

// Per-report sheet layout mirroring the client's "LAPORAN PROGRAM" workbook:
// sheet name, title, column order, header labels, widths, number formats and
// the Total-row treatment of each column. Column keys match the keys the
// list endpoints' `compute*VisibleColumns` already use. Widths live per sheet
// in export-layout-widths.ts.

const DEFAULT_PLACEMENT = {
  companyRow: 2,
  titleRow: 5,
  firstFilterRow: 7,
  companyRowHeight: 41,
  titleRowHeight: 33,
  companyVertical: "middle",
  titleVertical: "middle",
} as const;

// The "Rekap Penjualan Material" sheet starts one row higher than the others,
// with a 30pt company row and a bottom-aligned title (as in the template).
const SALE_MATERIAL_PLACEMENT = {
  companyRow: 1,
  titleRow: 4,
  firstFilterRow: 6,
  companyRowHeight: 30,
  titleRowHeight: 30,
  companyVertical: "middle",
  titleVertical: "bottom",
} as const;

// The "Rekap Pembelian Material" sheet has 30pt title rows, bottom-aligned,
// not the 41/33 of the others.
const PURCHASE_MATERIAL_PLACEMENT = {
  ...DEFAULT_PLACEMENT,
  companyRowHeight: 30,
  titleRowHeight: 30,
  companyVertical: "bottom",
  titleVertical: "bottom",
} as const;

const PURCHASE_HAULAGE: ReportLayout = {
  ...DEFAULT_PLACEMENT,
  sheetName: "Rekap Pembelian Jasa Angkut",
  title: "REKAPITULASI PEMBELIAN JASA ANGKUTAN KENDARAAN EKSTERNAL",
  totalAlign: "center",
  columns: [
    noColumn(),
    dateColumn(PURCHASE_HAULAGE_WIDTHS.tanggal),
    textColumn("nama_pemasok", "NAMA PEMASOK", PURCHASE_HAULAGE_WIDTHS.nama_pemasok),
    textColumn("asal", "ASAL", PURCHASE_HAULAGE_WIDTHS.asal),
    textColumn("tujuan", "TUJUAN", PURCHASE_HAULAGE_WIDTHS.tujuan, "center"),
    textColumn("no_sj_bds", "NO. SJ BDS", PURCHASE_HAULAGE_WIDTHS.no_sj_bds, "center"),
    textColumn("nopol", "NOPOL", PURCHASE_HAULAGE_WIDTHS.nopol, "left"),
    textColumn("nama_material", "NAMA MATERIAL", PURCHASE_HAULAGE_WIDTHS.nama_material, "left"),
    quantity("qty_ton", "QTY (TON)", PURCHASE_HAULAGE_WIDTHS.qty_ton, true),
    quantity("qty_m3", "QTY (M3)", PURCHASE_HAULAGE_WIDTHS.qty_m3, false),
    unitPrice(PURCHASE_HAULAGE_WIDTHS.harsat),
    amount("dpp", "DPP", PURCHASE_HAULAGE_WIDTHS.dpp, NUM_FMT.amount),
    amount("ppn", "PPN", PURCHASE_HAULAGE_WIDTHS.ppn, NUM_FMT.amount),
    amount("total", "TOTAL", PURCHASE_HAULAGE_WIDTHS.total, NUM_FMT.amount),
  ],
};

const PURCHASE_MATERIAL: ReportLayout = {
  ...PURCHASE_MATERIAL_PLACEMENT,
  sheetName: "Rekap Pembelian Material",
  title: "REKAPITULASI PEMBELIAN MATERIAL",
  totalAlign: "center",
  columns: [
    noColumn(),
    dateColumn(PURCHASE_MATERIAL_WIDTHS.tanggal),
    textColumn("nama_pemasok", "NAMA PEMASOK", PURCHASE_MATERIAL_WIDTHS.nama_pemasok),
    textColumn("no_do_bds", "NO. DO BDS", PURCHASE_MATERIAL_WIDTHS.no_do_bds, "center"),
    textColumn("no_sj_bds", "NO. SJ BDS", PURCHASE_MATERIAL_WIDTHS.no_sj_bds, "center"),
    textColumn("nopol", "NOPOL", PURCHASE_MATERIAL_WIDTHS.nopol, "left"),
    textColumn("nama_material", "NAMA MATERIAL", PURCHASE_MATERIAL_WIDTHS.nama_material, "left"),
    quantity("qty_ton", "QTY (TON)", PURCHASE_MATERIAL_WIDTHS.qty_ton, true),
    quantity("qty_m3", "QTY (M3)", PURCHASE_MATERIAL_WIDTHS.qty_m3, false),
    unitPrice(PURCHASE_MATERIAL_WIDTHS.harsat),
    amount("dpp", "DPP", PURCHASE_MATERIAL_WIDTHS.dpp, NUM_FMT.plainAmount),
    amount("ppn", "PPN", PURCHASE_MATERIAL_WIDTHS.ppn, NUM_FMT.plainAmount),
    amount("total", "TOTAL", PURCHASE_MATERIAL_WIDTHS.total, NUM_FMT.plainAmount),
  ],
};

const SALE_MATERIAL: ReportLayout = {
  ...SALE_MATERIAL_PLACEMENT,
  sheetName: "Rekap Penjualan Material",
  title: "REKAPITULASI PENJUALAN MATERIAL",
  totalAlign: "left",
  columns: [
    noColumn(),
    dateColumn(SALE_MATERIAL_WIDTHS.tanggal),
    textColumn("nama_pelanggan", "NAMA PELANGGAN", SALE_MATERIAL_WIDTHS.nama_pelanggan),
    textColumn("no_sj_bds", "NO. SJ BDS", SALE_MATERIAL_WIDTHS.no_sj_bds, "center"),
    textColumn("nopol", "NOPOL", SALE_MATERIAL_WIDTHS.nopol, "left"),
    textColumn("nama_material", "NAMA MATERIAL", SALE_MATERIAL_WIDTHS.nama_material, "left"),
    quantity("qty_ton", "QTY (TON)", SALE_MATERIAL_WIDTHS.qty_ton, false),
    quantity("qty_m3", "QTY (M3)", SALE_MATERIAL_WIDTHS.qty_m3, true),
    unitPrice(SALE_MATERIAL_WIDTHS.harsat),
    numberColumn("dpp", "DPP", SALE_MATERIAL_WIDTHS.dpp, {
      numFmt: NUM_FMT.amount,
      sumInTotal: true,
      totalNumFmt: NUM_FMT.quantity,
      align: "left",
    }),
    amount("ppn", "PPN", SALE_MATERIAL_WIDTHS.ppn, NUM_FMT.quantity),
    amount("total", "TOTAL", SALE_MATERIAL_WIDTHS.total, NUM_FMT.quantity),
  ],
};

const SALE_HAULAGE: ReportLayout = {
  ...DEFAULT_PLACEMENT,
  sheetName: "Rekap Penjualan Jasa Angkut",
  title: "REKAPITULASI PENJUALAN JASA ANGKUT",
  totalAlign: "center",
  titleLastColumn: 14,
  columns: [
    noColumn(),
    dateColumn(SALE_HAULAGE_WIDTHS.tanggal),
    textColumn("nama_pelanggan", "NAMA PELANGGAN", SALE_HAULAGE_WIDTHS.nama_pelanggan),
    textColumn("asal", "ASAL", SALE_HAULAGE_WIDTHS.asal),
    textColumn("tujuan", "TUJUAN", SALE_HAULAGE_WIDTHS.tujuan, "center"),
    textColumn("no_sj_bds", "NO. SJ BDS", SALE_HAULAGE_WIDTHS.no_sj_bds, "center"),
    textColumn("nopol", "NOPOL", SALE_HAULAGE_WIDTHS.nopol, "left"),
    textColumn("nama_material", "NAMA MATERIAL", SALE_HAULAGE_WIDTHS.nama_material, "left"),
    groupedQuantity("qty_loading_ton", "TON", SALE_HAULAGE_WIDTHS.qty_loading_ton, "loading", true),
    groupedQuantity("qty_loading_m3", "M3", SALE_HAULAGE_WIDTHS.qty_loading_m3, "loading", false),
    groupedQuantity(
      "qty_unloading_ton",
      "TON",
      SALE_HAULAGE_WIDTHS.qty_unloading_ton,
      "unloading",
      true,
    ),
    groupedQuantity(
      "qty_unloading_m3",
      "M3",
      SALE_HAULAGE_WIDTHS.qty_unloading_m3,
      "unloading",
      false,
    ),
    groupedQuantity("selisih_ton", "TON", SALE_HAULAGE_WIDTHS.selisih_ton, "difference", false),
    groupedQuantity("selisih_m3", "M3", SALE_HAULAGE_WIDTHS.selisih_m3, "difference", false),
    unitPrice(SALE_HAULAGE_WIDTHS.harsat),
    amount("dpp", "DPP", SALE_HAULAGE_WIDTHS.dpp, NUM_FMT.amount),
    amount("ppn", "PPN", SALE_HAULAGE_WIDTHS.ppn, NUM_FMT.amount),
    amount("total", "TOTAL", SALE_HAULAGE_WIDTHS.total, NUM_FMT.amount),
  ],
};

const TRAVEL_ALLOWANCE: ReportLayout = {
  ...DEFAULT_PLACEMENT,
  sheetName: "Rekap Uang Jalan",
  title: "REKAPITULASI UANG JALAN",
  totalAlign: "center",
  columns: [
    noColumn(),
    dateColumn(TRAVEL_ALLOWANCE_WIDTHS.tanggal),
    textColumn("nama_sopir", "NAMA SOPIR", TRAVEL_ALLOWANCE_WIDTHS.nama_sopir),
    textColumn("nopol", "NOPOL", TRAVEL_ALLOWANCE_WIDTHS.nopol, "left"),
    textColumn(
      "jenis_kendaraan",
      "JENIS KENDARAAN",
      TRAVEL_ALLOWANCE_WIDTHS.jenis_kendaraan,
      "left",
    ),
    textColumn("no_sj_bds", "NO. SJ BDS", TRAVEL_ALLOWANCE_WIDTHS.no_sj_bds, "center"),
    textColumn("nama_material", "NAMA MATERIAL", TRAVEL_ALLOWANCE_WIDTHS.nama_material, "left"),
    textColumn("asal", "ASAL", TRAVEL_ALLOWANCE_WIDTHS.asal),
    textColumn("tujuan", "TUJUAN", TRAVEL_ALLOWANCE_WIDTHS.tujuan, "center"),
    numberColumn("uang_jalan", "UANG JALAN", TRAVEL_ALLOWANCE_WIDTHS.uang_jalan, {
      numFmt: NUM_FMT.integer,
      sumInTotal: true,
      totalNumFmt: NUM_FMT.plainAmount,
    }),
  ],
};

export const REPORT_LAYOUTS: Record<ReportType, ReportLayout> = {
  "purchase-haulage": PURCHASE_HAULAGE,
  "purchase-material": PURCHASE_MATERIAL,
  "sale-material": SALE_MATERIAL,
  "sale-haulage": SALE_HAULAGE,
  "travel-allowance": TRAVEL_ALLOWANCE,
};
