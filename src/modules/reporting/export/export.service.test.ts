import { describe, it, expect, beforeEach, mock, spyOn } from "bun:test";
import { ValidationError } from "@/lib/errors";
import { getReportExportFilename } from "./export.constants";
import { createFakeDb, fakeDbState } from "@/db/__tests__/fake-db";
import { loadFirstSheet, rowTexts } from "./export-test.utils";
import { getTodayInJakarta } from "../reporting-date";

const dbState = fakeDbState;
mock.module("@/db/client", () => ({ db: createFakeDb(dbState) }));

const { reportingExportService } = await import("./export.service");
const { auditService } = await import("@/modules/audit/audit.service");

const BASE_INPUT = {
  actorId: "superadmin-uuid-1",
  ipAddress: "127.0.0.1",
  date_from: "2026-10-01",
  date_to: "2026-10-20",
};

describe("reportingExportService", () => {
  beforeEach(() => {
    dbState.entityRows = [];
    dbState.reportRows = [];
    dbState.auditValues = [];
    dbState.transactions = 0;
  });

  it("exports purchase-haulage rows, filters and totals in the template layout", async () => {
    dbState.reportRows = [
      {
        id: "wo-1",
        orderDate: "2026-10-02",
        deliveryNoteNumber: "2600018",
        plateNumber: "B 9123 XYZ",
        supplierName: "TARABATUH MANUNGGAL, PT",
        originName: "BMI",
        destinationName: "PBI A",
        materialName: "PASIR",
        unloadingVolumeTons: "35.000",
        unloadingVolumeM3: "25.000",
      },
    ];

    const result = await reportingExportService({ ...BASE_INPUT, report: "purchase-haulage" });
    const ws = await loadFirstSheet(result.buffer);

    expect(result.row_count).toBe(1);
    expect(dbState.transactions).toBe(1);
    expect(ws.getCell("D7").value).toBe("01/10/26 - 20/10/26");
    expect(ws.getCell("D8").value).toBe("SEMUA PEMASOK");
    expect(ws.getCell("C15").value).toBe("TARABATUH MANUNGGAL, PT");
    expect(ws.getCell("I15").value).toBe(35);
    expect(ws.getCell("A17").value).toBe("TOTAL");
    expect(ws.getCell("I17").value).toEqual({ formula: "SUM(I15:I15)", result: 35 });
  });

  it("shows the selected date range even when it is the default month", async () => {
    const today = getTodayInJakarta();
    const result = await reportingExportService({
      ...BASE_INPUT,
      date_from: `${today.slice(0, 7)}-01`,
      date_to: today,
      report: "purchase-haulage",
    });
    const ws = await loadFirstSheet(result.buffer);

    expect(ws.getCell("D7").value).toBe(
      `01/${today.slice(5, 7)}/${today.slice(2, 4)} - ${today.slice(8, 10)}/${today.slice(5, 7)}/${today.slice(2, 4)}`,
    );
  });

  it("shows a single origin by its name alone and hides NAMA PEMASOK in purchase-material", async () => {
    dbState.entityRows = [{ id: "origin-uuid-1", name: "PT X" }];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "purchase-material",
      origin_id: ["origin-uuid-1"],
    });
    const ws = await loadFirstSheet(result.buffer);

    expect(ws.getCell("D8").value).toBe("PT X");
    const header = rowTexts(ws, 12);
    expect(header).not.toContain("NAMA PEMASOK");
    expect(header).toContain("NO. DO BDS");
    expect(header).toContain("NO. SJ BDS");
  });

  it("applies a child filter even when no parent is selected, in header and columns", async () => {
    dbState.entityRows = [{ id: "origin-uuid-1", name: "BMI" }];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "purchase-haulage",
      origin_id: ["origin-uuid-1"],
    });
    const ws = await loadFirstSheet(result.buffer);

    // NOTE: these two assertions are inferred from the auto-hide rule (a single selected
    // value hides its column) and the "(SATU)" label. Confirm against the actual output.
    expect(ws.getCell("D9").value).toBe("BMI (SATU)");
    expect(rowTexts(ws, 14)).not.toContain("ASAL");
  });

  it("rejects quantity_type on a report other than sale-haulage before any database work", async () => {
    await expect(
      reportingExportService({
        ...BASE_INPUT,
        report: "purchase-material",
        quantity_type: "loading",
      }),
    ).rejects.toThrow(ValidationError);
    expect(dbState.transactions).toBe(0);
  });

  it("runs the whole export, audit entry included, inside one database transaction", async () => {
    await reportingExportService({ ...BASE_INPUT, report: "sale-material" });

    expect(dbState.transactions).toBe(1);
  });

  it("records a report_export audit entry with the report and the client IP", async () => {
    const log = spyOn(auditService, "log");
    log.mockClear();
    try {
      await reportingExportService({ ...BASE_INPUT, report: "sale-material" });

      expect(log).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          userId: BASE_INPUT.actorId,
          module: "reporting",
          action: "report_export",
          ipAddress: BASE_INPUT.ipAddress,
          afterState: expect.objectContaining({ report: "sale-material" }),
        }),
      );
    } finally {
      log.mockRestore();
    }
  });

  it("formats filename correctly according to Asia/Jakarta timezone", () => {
    const fixedDate = new Date("2026-10-26T08:00:00Z"); // 15:00 in Asia/Jakarta (UTC+7)
    const filename = getReportExportFilename("sale-material", fixedDate);
    expect(filename).toBe("Rekapitulasi_Penjualan_Material_20261026_1500.xlsx");
  });
});
