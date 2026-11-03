import { formatTableDate, orderDateFor } from "./dates";
import { computeTotals, hiddenColumns, matchingRows, pageSizes } from "./engine";
import type { ReportKey, ReportView, Totals, WorkOrderSpec } from "./types";

const REPORT_LABEL: Record<ReportKey, string> = {
  "purchase-haulage": "Pembelian Jasa Angkut",
  "purchase-material": "Pembelian Material",
  "sale-material": "Penjualan Material",
  "sale-haulage": "Penjualan Jasa Angkut",
  "travel-allowance": "Uang Jalan",
};

function milli(value: number): string {
  return (value / 1000).toFixed(3);
}

function rupiah(value: number): string {
  return `Rp ${value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

function totalsLine(view: ReportView, t: Totals): string {
  switch (view.report) {
    case "travel-allowance":
      return `UANG JALAN ${rupiah(t.travelAllowance)}`;
    case "sale-haulage":
      return saleHaulageTotals(view, t);
    default:
      return `QTY (TON) ${milli(t.loadingTon)} | QTY (M3) ${milli(t.loadingM3)}`;
  }
}

// The Total row only carries the QTY group(s) kept by Jenis Kuantitas (AC-R24.07).
function saleHaulageTotals(view: ReportView, t: Totals): string {
  const loading = `LOADING ${milli(t.loadingTon)} t / ${milli(t.loadingM3)} m3`;
  const unloading = `UNLOADING ${milli(t.unloadingTon)} t / ${milli(t.unloadingM3)} m3`;
  const diff = `SELISIH ${milli(t.diffTon)} t / ${milli(t.diffM3)} m3`;
  if (view.quantityType === "loading") {
    return loading;
  }
  if (view.quantityType === "unloading") {
    return unloading;
  }
  return `${loading} | ${unloading} | ${diff}`;
}

function filterSummary(view: ReportView): string {
  const parts = Object.entries(view.filters).map(([key, values]) => `${key}=${values.join(",")}`);
  const quantity = view.quantityType ? [`quantity_type=${view.quantityType}`] : [];
  const all = [...parts, ...quantity];
  return all.length === 0 ? "(tanpa filter)" : all.join("  ");
}

function printView(specs: WorkOrderSpec[], view: ReportView, today: string): void {
  const rows = matchingRows(specs, view);
  if (rows.length !== view.expectCount) {
    throw new Error(
      `Seed self-check failed for ${view.id}: engine counted ${rows.length}, expected ${view.expectCount}.`,
    );
  }
  const from = formatTableDate(orderDateFor(today, view.fromDaysAgo));
  const to = formatTableDate(orderDateFor(today, view.toDaysAgo));
  const sizes = pageSizes(rows.length);
  const pages = sizes.length === 0 ? "0" : `${sizes.length} (${sizes.join("+")})`;
  const hidden = hiddenColumns(view);

  console.log(`[${view.id}] ${REPORT_LABEL[view.report]} - ${view.title}`);
  console.log(`  Tanggal  : ${from} s/d ${to}`);
  console.log(`  Filter   : ${filterSummary(view)}`);
  if (rows.length === 0) {
    console.log('  Hasil    : 0 baris -> teks "Data tidak ditemukan"');
  } else {
    console.log(`  Baris    : ${rows.length} | Halaman: ${pages}`);
    console.log(`  Total    : ${totalsLine(view, computeTotals(rows))}`);
  }
  console.log(`  Disembunyikan: ${hidden.length === 0 ? "-" : hidden.join(", ")}`);
  if (view.note) {
    console.log(`  Catatan  : ${view.note}`);
  }
  console.log("");
}

export function printExpectationSheet(
  specs: WorkOrderSpec[],
  views: ReportView[],
  today: string,
): void {
  console.log("");
  console.log("=== LEMBAR EKSPEKTASI (FE-S5-04/05/06) ===");
  console.log(`Hari ini (Asia/Jakarta): ${formatTableDate(today)} | ${specs.length} SPK di-seed`);
  console.log("Berlaku jika tidak ada SPK `done` lain di rentang 62 hari terakhir.");
  console.log("Satuan QTY: ton / m3 (3 desimal). Selisih = loading - unloading.");
  console.log("Export: jumlah baris file XLSX = kolom Baris di bawah, semuanya dalam 1 sheet.");
  console.log("Kolom disembunyikan untuk uang jalan mengikuti MRTM (cek mrtm-table-columns.md).");
  console.log("");
  for (const view of views) {
    printView(specs, view, today);
  }
}
