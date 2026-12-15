import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NUM_FMT } from "./export-styles";
import { createFakeDb, fakeDbState } from "@/db/__tests__/fake-db";
import { loadFirstSheet, rowTexts } from "./export-test.utils";

const dbState = fakeDbState;
mock.module("@/db/client", () => ({ db: createFakeDb(dbState) }));

const { reportingExportService } = await import("./export.service");

const BASE_INPUT = {
  actorId: "superadmin-uuid-1",
  ipAddress: "127.0.0.1",
  date_from: "2026-10-01",
  date_to: "2026-10-20",
};

const SALE_HAULAGE_ROW = {
  id: "wo-1",
  orderDate: "2026-10-10",
  deliveryNoteNumber: "SJ-100",
  plateNumber: "B 5555 XYZ",
  customerName: "PT PELANGGAN",
  originName: "QUARRY A",
  destinationName: "BATCHING PLANT",
  materialName: null,
  loadingVolumeTons: "20.000",
  loadingVolumeM3: "15.000",
  unloadingVolumeTons: "19.500",
  unloadingVolumeM3: "14.500",
  volumeDifferenceTons: "0.500",
  volumeDifferenceM3: "0.500",
};

describe("reportingExportService: sales reports", () => {
  beforeEach(() => {
    dbState.entityRows = [];
    dbState.reportRows = [];
    dbState.auditValues = [];
    dbState.transactions = 0;
  });

  it("lists several selected customers comma-separated", async () => {
    dbState.entityRows = [
      { id: "cust-1", name: "TBM, PT" },
      { id: "cust-2", name: "YUDI" },
    ];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "sale-haulage",
      customer_id: ["cust-1", "cust-2"],
    });
    const ws = await loadFirstSheet(result.buffer);

    expect(ws.getCell("D8").value).toBe("TBM, PT, YUDI");
  });

  it("exports sale-haulage loading-only with the QTY LOADING group header", async () => {
    dbState.reportRows = [SALE_HAULAGE_ROW];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "sale-haulage",
      quantity_type: "loading",
    });
    const ws = await loadFirstSheet(result.buffer);

    expect(ws.getCell("D12").value).toBe("QTY LOADING");
    expect(ws.getCell("I14").value).toBe("QTY LOADING");
    expect(rowTexts(ws, 14)).not.toContain("QTY UNLOADING");
    expect(ws.getCell("I15").value).toBe("TON");
    expect(ws.getCell("J15").value).toBe("M3");
    expect(ws.getCell("K15").value).toBe("HARSAT");
    expect(ws.getCell("I16").value).toBe(20);
  });

  it("exports SELISIH as loading minus unloading, flipping the stored sign", async () => {
    dbState.reportRows = [
      {
        ...SALE_HAULAGE_ROW,
        loadingVolumeTons: "37.000",
        unloadingVolumeTons: "38.000",
        volumeDifferenceTons: "1.000",
        volumeDifferenceM3: "0.714",
      },
      {
        ...SALE_HAULAGE_ROW,
        deliveryNoteNumber: "SJ-101",
        volumeDifferenceTons: "0.000",
        volumeDifferenceM3: "0.000",
      },
    ];

    const result = await reportingExportService({ ...BASE_INPUT, report: "sale-haulage" });
    const ws = await loadFirstSheet(result.buffer);

    // 37 loaded, 38 unloaded: the template shows (1.00), i.e. -1 loading - unloading.
    expect(ws.getCell("M16").value).toBe(-1);
    expect(ws.getCell("N16").value).toBe(-0.714);
    expect(Object.is(ws.getCell("M17").value, 0)).toBe(true);
    expect(ws.getCell("M16").numFmt).toBe(NUM_FMT.difference);
  });

  it("lists sale-material filters in AC-R32.02 order", async () => {
    const result = await reportingExportService({ ...BASE_INPUT, report: "sale-material" });
    const ws = await loadFirstSheet(result.buffer);

    expect(ws.getCell("A6").value).toBe("Tanggal");
    expect(ws.getCell("A7").value).toBe("Nama Pelanggan");
    expect(ws.getCell("A8").value).toBe("Jenis Kendaraan");
    expect(ws.getCell("D8").value).toBe("SEMUA JENIS");
    expect(ws.getCell("A9").value).toBe("Nama Material");
  });

  it("exports zero for SPKs without a redeemed primary voucher", async () => {
    dbState.reportRows = [
      {
        id: "redeemed-primary",
        orderDate: "2026-10-12",
        deliveryNoteNumber: "SJ-PRIMARY",
        plateNumber: "B 7777 ABC",
        driverName: "SOPIR BUDI",
        vehicleCategoryName: "DT TRONTON",
        originName: "PABRIK",
        destinationName: "PROYEK",
        materialName: "PASIR",
        travelAllowanceAmount: "500000.00",
      },
      {
        id: "redeemed-additional-only",
        orderDate: "2026-10-13",
        deliveryNoteNumber: "SJ-ADDITIONAL",
        plateNumber: "B 7778 ABC",
        driverName: "SOPIR ANI",
        vehicleCategoryName: "DT TRONTON",
        originName: "PABRIK",
        destinationName: "PROYEK",
        materialName: "PASIR",
        travelAllowanceAmount: "0",
      },
    ];

    const result = await reportingExportService({ ...BASE_INPUT, report: "travel-allowance" });
    const ws = await loadFirstSheet(result.buffer);

    expect(result.row_count).toBe(2);
    expect(ws.getCell("J15").value).toBe(500000);
    expect(ws.getCell("J16").value).toBe(0);
    expect(ws.getCell("J18").value).toEqual({ formula: "SUM(J15:J16)", result: 500000 });
  });

  it("exports travel-allowance with the UANG JALAN total", async () => {
    dbState.reportRows = [
      {
        id: "wo-1",
        orderDate: "2026-10-12",
        deliveryNoteNumber: "SJ-200",
        plateNumber: "B 7777 ABC",
        driverName: "SOPIR BUDI",
        vehicleCategoryName: "DT TRONTON",
        originName: "PABRIK",
        destinationName: "PROYEK",
        materialName: "PASIR",
        travelAllowanceAmount: "450000.00",
      },
    ];

    const result = await reportingExportService({ ...BASE_INPUT, report: "travel-allowance" });
    const ws = await loadFirstSheet(result.buffer);

    expect(rowTexts(ws, 14)).toContain("JENIS KENDARAAN");
    expect(ws.getCell("J15").value).toBe(450000);
    expect(ws.getCell("J17").value).toEqual({ formula: "SUM(J15:J15)", result: 450000 });
    expect(ws.getCell("J17").numFmt).toBe(NUM_FMT.plainAmount);
  });
});
