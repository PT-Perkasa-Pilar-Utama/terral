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

// Per-report sheet layout mirroring the client's "LAPORAN PROGRAM" workbook:
// sheet name, title, column order, header labels, widths, number formats and
// the Total-row treatment of each column. Column keys match the keys the
// list endpoints' `compute*VisibleColumns` already use. Widths and row numbers
// are the template's measured values, so they stay as table data.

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

const PURCHASE_HAULAGE: ReportLayout = {
  ...DEFAULT_PLACEMENT,
  sheetName: "Rekap Pembelian Jasa Angkut",
  title: "REKAPITULASI PEMBELIAN JASA ANGKUTAN KENDARAAN EKSTERNAL",
  totalAlign: "center",
  columns: [
    noColumn(),
    dateColumn(20.83),
    textColumn("nama_pemasok", "NAMA PEMASOK", 23.83),
    textColumn("asal", "ASAL", 16.5),
    textColumn("tujuan", "TUJUAN", 18.16, "center"),
    textColumn("no_sj_bds", "NO. SJ BDS", 24.66, "center"),
    textColumn("nopol", "NOPOL", 22.5, "left"),
    textColumn("nama_material", "NAMA MATERIAL", 38.66, "left"),
    quantity("qty_ton", "QTY (TON)", 14.5, true),
    quantity("qty_m3", "QTY (M3)", 14.5, false),
    unitPrice(13.5),
    amount("dpp", "DPP", 16.83, NUM_FMT.amount),
    amount("ppn", "PPN", 18.16, NUM_FMT.amount),
    amount("total", "TOTAL", 14.83, NUM_FMT.amount),
  ],
};

// The "Rekap Pembelian Material" sheet has 30pt title rows, bottom-aligned, not the 41/33 of the others.
const PURCHASE_MATERIAL: ReportLayout = {
  ...DEFAULT_PLACEMENT,
  companyRowHeight: 30,
  titleRowHeight: 30,
  companyVertical: "bottom",
  titleVertical: "bottom",
  sheetName: "Rekap Pembelian Material",
  title: "REKAPITULASI PEMBELIAN MATERIAL",
  totalAlign: "center",
  columns: [
    noColumn(),
    dateColumn(15.66),
    textColumn("nama_pemasok", "NAMA PEMASOK", 23.83),
    textColumn("no_do_bds", "NO. DO BDS", 16.5, "center"),
    textColumn("no_sj_bds", "NO. SJ BDS", 18.16, "center"),
    textColumn("nopol", "NOPOL", 23.66, "left"),
    textColumn("nama_material", "NAMA MATERIAL", 26.33, "left"),
    quantity("qty_ton", "QTY (TON)", 22.33, true),
    quantity("qty_m3", "QTY (M3)", 14.5, false),
    unitPrice(14.5),
    amount("dpp", "DPP", 14.5, NUM_FMT.plainAmount),
    amount("ppn", "PPN", 16.83, NUM_FMT.plainAmount),
    amount("total", "TOTAL", 18.16, NUM_FMT.plainAmount),
  ],
};

const SALE_MATERIAL: ReportLayout = {
  ...SALE_MATERIAL_PLACEMENT,
  sheetName: "Rekap Penjualan Material",
  title: "REKAPITULASI PENJUALAN MATERIAL",
  totalAlign: "left",
  columns: [
    noColumn(),
    dateColumn(15.66),
    textColumn("nama_pelanggan", "NAMA PELANGGAN", 25),
    textColumn("no_sj_bds", "NO. SJ BDS", 16.5, "center"),
    textColumn("nopol", "NOPOL", 24.83, "left"),
    textColumn("nama_material", "NAMA MATERIAL", 26.33, "left"),
    quantity("qty_ton", "QTY (TON)", 18.66, false),
    quantity("qty_m3", "QTY (M3)", 18.66, true),
    unitPrice(26.33),
    numberColumn("dpp", "DPP", 26.33, {
      numFmt: NUM_FMT.amount,
      sumInTotal: true,
      totalNumFmt: NUM_FMT.quantity,
      align: "left",
    }),
    amount("ppn", "PPN", 22.33, NUM_FMT.quantity),
    amount("total", "TOTAL", 22.16, NUM_FMT.quantity),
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
    dateColumn(20.83),
    textColumn("nama_pelanggan", "NAMA PELANGGAN", 26.66),
    textColumn("asal", "ASAL", 16.5),
    textColumn("tujuan", "TUJUAN", 18.16, "center"),
    textColumn("no_sj_bds", "NO. SJ BDS", 24.66, "center"),
    textColumn("nopol", "NOPOL", 22.5, "left"),
    textColumn("nama_material", "NAMA MATERIAL", 38.66, "left"),
    groupedQuantity("qty_loading_ton", "TON", 14.33, "loading", true),
    groupedQuantity("qty_loading_m3", "M3", 14.33, "loading", false),
    groupedQuantity("qty_unloading_ton", "TON", 14.33, "unloading", true),
    groupedQuantity("qty_unloading_m3", "M3", 14.33, "unloading", false),
    groupedQuantity("selisih_ton", "TON", 17, "difference", false),
    groupedQuantity("selisih_m3", "M3", 17, "difference", false),
    unitPrice(14),
    amount("dpp", "DPP", 15, NUM_FMT.amount),
    amount("ppn", "PPN", 14, NUM_FMT.amount),
    amount("total", "TOTAL", 15, NUM_FMT.amount),
  ],
};

const TRAVEL_ALLOWANCE: ReportLayout = {
  ...DEFAULT_PLACEMENT,
  sheetName: "Rekap Uang Jalan",
  title: "REKAPITULASI UANG JALAN",
  totalAlign: "center",
  columns: [
    noColumn(),
    dateColumn(20.83),
    textColumn("nama_sopir", "NAMA SOPIR", 26.5),
    textColumn("nopol", "NOPOL", 16.5, "left"),
    textColumn("jenis_kendaraan", "JENIS KENDARAAN", 25.5, "left"),
    textColumn("no_sj_bds", "NO. SJ BDS", 24.66, "center"),
    textColumn("nama_material", "NAMA MATERIAL", 25.66, "left"),
    textColumn("asal", "ASAL", 26.83),
    textColumn("tujuan", "TUJUAN", 28.5, "center"),
    numberColumn("uang_jalan", "UANG JALAN", 17.5, {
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
