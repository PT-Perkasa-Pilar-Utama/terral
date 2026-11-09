import { describe, it, expect } from "bun:test";
import { renderReportWorkbook } from "./export-workbook";
import type { ExportRow, FilterLine } from "./export-workbook.types";
import { REPORT_LAYOUTS } from "./export-layouts";
import { NUM_FMT } from "./export-styles";
import { formatFilterDate, formatSelection } from "./export-filter-lines";
import { loadFirstSheet, rowTexts } from "./export-test.utils";

const PURCHASE_HAULAGE_COLUMNS = REPORT_LAYOUTS["purchase-haulage"].columns.map((c) => c.key);
const SALE_HAULAGE_COLUMNS = REPORT_LAYOUTS["sale-haulage"].columns.map((c) => c.key);

const PURCHASE_FILTERS: FilterLine[] = [
  { label: "Tanggal", value: "01/10/26 - 20/10/26" },
  { label: "Nama Pemasok", value: "SEMUA PEMASOK" },
  { label: "Lokasi Asal", value: "SEMUA ASAL" },
  { label: "Lokasi Tujuan", value: "SEMUA TUJUAN" },
  { label: "Jenis Kendaraan", value: "SEMUA JENIS" },
];

const HAULAGE_ROW: ExportRow = {
  no: 1,
  tanggal: "2026-10-02",
  nama_pemasok: "BBSR, PT",
  asal: "BMI",
  tujuan: "PBI A",
  no_sj_bds: "1001",
  nopol: "DA 1904 BC",
  nama_material: "SPLIT 5-25 EX BMI",
  qty_ton: 37,
  qty_m3: 26.429,
  harsat: null,
  dpp: null,
  ppn: null,
  total: null,
};

async function renderPurchaseHaulage(
  rows: ExportRow[],
): Promise<Awaited<ReturnType<typeof loadFirstSheet>>> {
  const buffer = await renderReportWorkbook({
    layout: REPORT_LAYOUTS["purchase-haulage"],
    visibleColumns: PURCHASE_HAULAGE_COLUMNS,
    filterLines: PURCHASE_FILTERS,
    rows,
  });
  return loadFirstSheet(buffer);
}

describe("renderReportWorkbook", () => {
  it("places company, merged title and filter block like the template", async () => {
    const ws = await renderPurchaseHaulage([HAULAGE_ROW]);

    expect(ws.name).toBe("Rekap Pembelian Jasa Angkut");
    expect(ws.getCell("A2").value).toBe("PT. BANGUN DJAJA SENTOSA");
    expect(ws.getCell("A5").value).toBe("REKAPITULASI PEMBELIAN JASA ANGKUT KENDARAAN EKSTERNAL");
    expect(ws.getCell("N5").isMerged).toBe(true);
    expect(ws.getCell("A7").value).toBe("Tanggal");
    expect(ws.getCell("C7").value).toBe(":");
    expect(ws.getCell("D7").value).toBe("01/10/26 - 20/10/26");
    expect(ws.getCell("D11").value).toBe("SEMUA JENIS");
  });

  it("writes the styled header row three rows below the last filter", async () => {
    const ws = await renderPurchaseHaulage([HAULAGE_ROW]);

    expect(rowTexts(ws, 14)).toEqual([
      "NO",
      "TANGGAL",
      "NAMA PEMASOK",
      "ASAL",
      "TUJUAN",
      "NO. SJ BDS",
      "NOPOL",
      "NAMA MATERIAL",
      "QTY (TON)",
      "QTY (M3)",
      "HARSAT",
      "DPP",
      "PPN",
      "TOTAL",
    ]);
    const fill = ws.getCell("A14").fill;
    expect(fill.type === "pattern" ? fill.fgColor?.argb : undefined).toBe("FFF2DCDB");
    expect(ws.getColumn("H").width).toBe(38.66);
  });

  it("writes dates and quantities as typed cells with template formats", async () => {
    const ws = await renderPurchaseHaulage([HAULAGE_ROW]);

    const dateCell = ws.getCell("B15");
    expect(dateCell.value).toEqual(new Date(Date.UTC(2026, 9, 2)));
    expect(dateCell.numFmt).toBe(NUM_FMT.date);
    expect(ws.getCell("A15").alignment.horizontal).toBe("center");
    expect(ws.getCell("E15").alignment.horizontal).toBe("left");
    expect(ws.getCell("I15").value).toBe(37);
    expect(ws.getCell("I15").numFmt).toBe(NUM_FMT.quantity);
    expect(ws.getCell("I15").font.bold).toBe(true);
    expect(ws.getCell("J15").font.bold).toBe(true);
    expect(ws.getCell("K15").value).toBe("-");
  });

  it("right-aligns the dash written for a missing number", async () => {
    const ws = await renderPurchaseHaulage([HAULAGE_ROW, { ...HAULAGE_ROW, qty_ton: null }]);

    expect(ws.getCell("K15").value).toBe("-");
    expect(ws.getCell("K15").alignment.horizontal).toBe("right");
    expect(ws.getCell("I16").value).toBe("-");
    expect(ws.getCell("I16").alignment.horizontal).toBe("right");
    // A real number keeps the template's default alignment.
    expect(ws.getCell("I15").alignment.horizontal).toBeUndefined();
  });

  it("writes a TOTAL row with SUM formulas after one blank row", async () => {
    const ws = await renderPurchaseHaulage([HAULAGE_ROW, { ...HAULAGE_ROW, no: 2, qty_ton: 38 }]);

    expect(rowTexts(ws, 17)).toEqual([]);
    expect(ws.getCell("A18").value).toBe("TOTAL");
    expect(ws.getCell("I18").value).toEqual({ formula: "SUM(I15:I16)", result: 75 });
    expect(ws.getCell("I18").alignment.horizontal).toBe("right");
    expect(ws.getCell("K18").value).toBeNull();
  });

  it("expands column width beyond template default when rendered content is wider", async () => {
    const longName = "PT. BANGUN DJAJA SENTOSA ABADI MAKMUR SEJAHTERA INDONESIA";
    const ws = await renderPurchaseHaulage([{ ...HAULAGE_ROW, nama_material: longName }]);
    expect(ws.getColumn("H").width).toBe(longName.length + 3);
  });

  it("writes a zero TOTAL without formula when there are no rows", async () => {
    const ws = await renderPurchaseHaulage([]);

    expect(ws.getCell("A16").value).toBe("TOTAL");
    expect(ws.getCell("I16").value).toBe(0);
  });

  it("drops hidden columns and narrows the title merge", async () => {
    const buffer = await renderReportWorkbook({
      layout: REPORT_LAYOUTS["purchase-haulage"],
      visibleColumns: PURCHASE_HAULAGE_COLUMNS.filter((key) => key !== "nama_pemasok"),
      filterLines: PURCHASE_FILTERS,
      rows: [HAULAGE_ROW],
    });
    const ws = await loadFirstSheet(buffer);

    expect(rowTexts(ws, 14)).not.toContain("NAMA PEMASOK");
    expect(ws.getCell("M5").isMerged).toBe(true);
    expect(ws.getCell("N5").isMerged).toBe(false);
  });

  it("adds the merged QTY group row for sale-haulage", async () => {
    const buffer = await renderReportWorkbook({
      layout: REPORT_LAYOUTS["sale-haulage"],
      visibleColumns: SALE_HAULAGE_COLUMNS,
      filterLines: [
        ...PURCHASE_FILTERS,
        { label: "Jenis Kuantitas", value: "QTY LOADING / QTY UNLOADING / SEMUA JENIS" },
      ],
      rows: [{ no: 1, tanggal: "2026-10-02", selisih_ton: -1 }],
    });
    const ws = await loadFirstSheet(buffer);

    expect(ws.getCell("I14").value).toBe("QTY LOADING");
    expect(ws.getCell("J14").isMerged).toBe(true);
    expect(ws.getCell("K14").value).toBe("QTY UNLOADING");
    expect(ws.getCell("M14").value).toBe("SELISIH LOAD - UNLOAD");
    expect(ws.getCell("I15").value).toBe("TON");
    expect(ws.getCell("M16").font.color?.argb).toBe("FF366092");
    expect(ws.getCell("M16").border.bottom?.style).toBe("hair");
    expect(ws.getCell("I14").border.top?.style).toBe("thin");
    expect(ws.getCell("J14").border.right?.style).toBe("hair");
  });

  it("starts the sale-material sheet one row higher", async () => {
    const buffer = await renderReportWorkbook({
      layout: REPORT_LAYOUTS["sale-material"],
      visibleColumns: REPORT_LAYOUTS["sale-material"].columns.map((c) => c.key),
      filterLines: [{ label: "Tanggal", value: "01/10/26 - 20/10/26" }],
      rows: [],
    });
    const ws = await loadFirstSheet(buffer);

    expect(ws.getCell("A1").value).toBe("PT. BANGUN DJAJA SENTOSA");
    expect(ws.getCell("A4").value).toBe("REKAPITULASI PENJUALAN MATERIAL");
    expect(ws.getCell("A6").value).toBe("Tanggal");
  });
});

describe("export filter formatting", () => {
  it("formats ISO dates as DD/MM/YY", () => {
    expect(formatFilterDate("2026-10-01")).toBe("01/10/26");
  });

  it("formats no, one and many selections like the template", () => {
    expect(formatSelection([], "SEMUA PEMASOK")).toBe("SEMUA PEMASOK");
    expect(formatSelection(["BBSR, PT"], "SEMUA PEMASOK")).toBe("BBSR, PT");
    expect(formatSelection(["AYUB", "BABAN"], "SEMUA SOPIR")).toBe("AYUB, BABAN");
  });
});

describe("export number formats", () => {
  it("shows quantities and differences with 3 decimals", () => {
    expect(NUM_FMT.quantity).toContain("#,##0.000");
    expect(NUM_FMT.difference).toContain("#,##0.000");
  });

  it("keeps sale-material amount totals at 2 decimals", () => {
    expect(NUM_FMT.decimalAmount).toContain("#,##0.00_)");
    expect(NUM_FMT.decimalAmount).not.toContain("#,##0.000");
  });
});
