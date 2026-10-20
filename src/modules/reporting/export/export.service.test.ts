import { describe, it, expect, beforeEach, afterEach, mock } from "bun:test";
import { getReportExportFilename } from "./export.constants";
import { getTodayInJakarta } from "../reporting-date";

let mockEntityRows: Array<{ id: string; name: string }> = [];
let mockDbRows: Array<Record<string, unknown>> = [];
let dbTransactionCalled = false;

type QueryChain = Promise<unknown> & {
  from: () => QueryChain;
  innerJoin: () => QueryChain;
  leftJoin: () => QueryChain;
  where: () => QueryChain;
  orderBy: () => QueryChain;
};

const createQueryChain = (data: unknown): QueryChain => {
  const p = Promise.resolve(data);
  const chain: QueryChain = Object.assign(p, {
    from: () => chain,
    innerJoin: () => chain,
    leftJoin: () => chain,
    where: () => chain,
    orderBy: () => chain,
  });
  return chain;
};

const selectMock = (fields?: unknown): QueryChain => {
  const isEntity =
    fields && typeof fields === "object" && "name" in fields && !("orderDate" in fields);
  return createQueryChain(isEntity ? mockEntityRows : mockDbRows);
};

const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});
mock.module("@/modules/audit/audit.service", () => ({ auditService: { log: mockAuditLog } }));
mock.module("@/db/client", () => ({
  db: {
    select: selectMock,
    transaction: async <T>(cb: (tx: unknown) => Promise<T>): Promise<T> => {
      dbTransactionCalled = true;
      return cb({ select: selectMock });
    },
  },
}));

import { parseSheetContent } from "./export-test.utils";
const { reportingExportService } = await import("./export.service");

describe("reportingExportService", () => {
  beforeEach(() => {
    mockEntityRows = [];
    mockDbRows = [];
    dbTransactionCalled = false;
    mockAuditLog.mockClear();
  });

  afterEach(() => {
    mockEntityRows = [];
    mockDbRows = [];
  });

  const BASE_INPUT = {
    actorId: "superadmin-uuid-1",
    ipAddress: "127.0.0.1",
    date_from: "2026-10-01",
    date_to: "2026-10-20",
  };

  it("exports purchase-haulage with title rows, custom date filter, table, and total row", async () => {
    mockDbRows = [
      {
        id: "wo-1",
        orderDate: "2026-10-02",
        deliveryNoteNumber: "2600018",
        plateNumber: "B 9123 XYZ",
        supplierName: "TARABATUH MANUNGGAL, PT",
        originName: "BMI",
        destinationName: "PBI A",
        materialName: "PASIR",
        loadingVolumeTons: "35.000",
        loadingVolumeM3: "25.000",
      },
    ];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "purchase-haulage",
    });

    expect(result.row_count).toBe(1);
    expect(dbTransactionCalled).toBe(true);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);

    const { rows } = await parseSheetContent(result.buffer);

    // Title rows
    expect(rows[0]?.[0]).toBe("PT. BANGUN DJAJA SENTOSA");
    expect(rows[1]?.[0]).toBe("REKAPITULASI PEMBELIAN JASA ANGKUT KENDARAAN EKSTERNAL");

    // Filter lines
    expect(rows[2]?.[0]).toBe("Tanggal : 2026-10-01 s/d 2026-10-20");
    expect(rows[3]?.[0]).toBe("Nama Pemasok : Semua");
    expect(rows[4]?.[0]).toBe("Lokasi Asal : Semua");
    expect(rows[5]?.[0]).toBe("Lokasi Tujuan : Semua");
    expect(rows[6]?.[0]).toBe("Jenis Kendaraan : Semua");

    // Table Header Row
    const headerRow = rows[7] ?? [];
    expect(headerRow).toEqual([
      "NO",
      "TANGGAL",
      "NAMA PEMASOK",
      "ASAL",
      "TUJUAN",
      "NO. S/J BDS",
      "NOPOL",
      "NAMA MATERIAL",
      "QTY (TON)",
      "QTY (M3)",
      "HARSAT",
      "DPP",
      "PPN",
      "TOTAL",
    ]);

    // Data Row & Total Row
    const dataRow = rows[8] ?? [];
    expect(dataRow[0]).toBe("1");
    expect(dataRow[1]).toBe("2026-10-02");

    const totalRow = rows[9] ?? [];
    expect(totalRow[0]).toBe("Total");
    const tonIndex = headerRow.indexOf("QTY (TON)");
    const m3Index = headerRow.indexOf("QTY (M3)");
    expect(totalRow[tonIndex]).toBe("35.000");
    expect(totalRow[m3Index]).toBe("25.000");
  });

  it("renders 'Tanggal : Semua' when date window matches the default date range", async () => {
    const today = getTodayInJakarta();
    const defaultFrom = `${today.slice(0, 7)}-01`;

    const result = await reportingExportService({
      ...BASE_INPUT,
      date_from: defaultFrom,
      date_to: today,
      report: "purchase-haulage",
    });

    const { rows } = await parseSheetContent(result.buffer);
    expect(rows[2]?.[0]).toBe("Tanggal : Semua");
  });

  it("exports purchase-material and auto-hides NAMA PEMASOK when supplier is single value", async () => {
    mockEntityRows = [{ id: "origin-uuid-1", name: "PT X" }];
    mockDbRows = [
      {
        id: "wo-1",
        orderDate: "2026-10-05",
        deliveryOrderNumber: "DO-001",
        deliveryNoteNumber: "SJ-001",
        plateNumber: "B 1234 ABC",
        originLocationName: "PT X",
        materialName: "BATU SPLIT",
        loadingVolumeTons: "10.000",
        loadingVolumeM3: "8.000",
      },
    ];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "purchase-material",
      origin_id: ["origin-uuid-1"],
    });

    const { rows } = await parseSheetContent(result.buffer);
    const headerRow = rows[5] ?? [];

    expect(headerRow).not.toContain("NAMA PEMASOK");
    expect(headerRow).toContain("NO. DO BDS");
    expect(headerRow).toContain("NO. S/J BDS");
  });

  it("exports sale-haulage with quantity_type header and column filtering", async () => {
    mockDbRows = [
      {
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
      },
    ];

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "sale-haulage",
      quantity_type: "loading",
    });

    const { rows } = await parseSheetContent(result.buffer);
    expect(rows[7]?.[0]).toBe("Jenis Kuantitas : QTY LOADING");

    const headerRow = rows[8] ?? [];
    expect(headerRow).toContain("QTY LOADING (TON)");
    expect(headerRow).toContain("QTY LOADING (M3)");
    expect(headerRow).not.toContain("QTY UNLOADING (TON)");
    expect(headerRow).not.toContain("SELISIH (TON)");
  });

  it("exports travel-allowance with real UANG JALAN column and sums", async () => {
    mockDbRows = [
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

    const result = await reportingExportService({
      ...BASE_INPUT,
      report: "travel-allowance",
    });

    const { rows } = await parseSheetContent(result.buffer);
    const headerRow = rows[7] ?? [];

    expect(headerRow).toContain("NAMA SOPIR");
    expect(headerRow).toContain("JENIS KENDARAAN");
    expect(headerRow).toContain("UANG JALAN");

    const totalRow = rows[9] ?? [];
    const ujIndex = headerRow.indexOf("UANG JALAN");
    expect(totalRow[ujIndex]).toBe("450000.00");
  });

  it("formats filename correctly according to Asia/Jakarta timezone", () => {
    const fixedDate = new Date("2026-10-26T08:00:00Z"); // 15:00 in Asia/Jakarta (UTC+7)
    const filename = getReportExportFilename("sale-material", fixedDate);
    expect(filename).toBe("Rekapitulasi_Penjualan_Material_20261026_1500.xlsx");
  });
});
