import { describe, it, expect, beforeEach, mock, spyOn } from "bun:test";
import ExcelJS from "exceljs";
import { createFakeDb, fakeDbState } from "@/db/__tests__/fake-db";

mock.module("@/db/client", () => ({ db: createFakeDb(fakeDbState) }));

const { exportService } = await import("./export.service");
const { auditService } = await import("@/modules/audit/audit.service");

const BASE_INPUT = {
  actorId: "actor-uuid-123",
  ipAddress: "192.168.1.1",
  include_raw: false,
};

const AUDIT_ROW = {
  id: "log-uuid-1",
  module: "work_orders",
  entityType: "work_order",
  entityId: "wo-uuid-999",
  action: "submit",
  beforeState: null,
  afterState: { status: "ready_to_process" },
  ipAddress: "127.0.0.1",
  createdAt: new Date("2026-06-05T10:00:00Z"),
  user: { id: "user-uuid", name: "Pengguna Satu", username: "user1" },
};

describe("exportService", () => {
  beforeEach(() => {
    fakeDbState.entityRows = [];
    fakeDbState.reportRows = [];
    fakeDbState.auditValues = [];
    fakeDbState.transactions = 0;
  });

  it("successfully exports audit logs and creates an audit entry for the export itself", async () => {
    fakeDbState.reportRows = [AUDIT_ROW];
    const log = spyOn(auditService, "log");
    log.mockClear();

    try {
      const result = await exportService(BASE_INPUT);

      expect(result.row_count).toBe(1);
      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(fakeDbState.transactions).toBe(1);

      // Parse generated Excel workbook using exceljs
      const rows = await parseExcelRows(result.buffer);
      expect(rows.length).toBe(1);
      expect(rows[0]?.["Pengguna"]).toBe("Pengguna Satu");
      expect(rows[0]?.["Tanggal & Waktu"]).toBe("05/06/2026 17:00:00");
      expect(rows[0]?.["Modul"]).toBe("work_orders");
      expect(rows[0]?.["Aksi"]).toBe("submit");
      expect(rows[0]?.["Alamat IP"]).toBe("127.0.0.1");

      // Verify the audit entry written in the same transaction
      expect(log).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          userId: "actor-uuid-123",
          module: "audit",
          entityType: "audit",
          action: "audit_export",
          ipAddress: "192.168.1.1",
        }),
      );
    } finally {
      log.mockRestore();
    }
  });

  it("includes raw data columns in Excel sheet if include_raw is true", async () => {
    fakeDbState.reportRows = [{ ...AUDIT_ROW, beforeState: { status: "ongoing" } }];

    const result = await exportService({
      ...BASE_INPUT,
      include_raw: true,
    });

    const rows = await parseExcelRows(result.buffer);
    expect(rows[0]?.["Data Sebelum (Raw)"]).toBe('{"status":"ongoing"}');
    expect(rows[0]?.["Data Sesudah (Raw)"]).toBe('{"status":"ready_to_process"}');
  });

  it("handles empty results by exporting a spreadsheet with no data rows", async () => {
    const result = await exportService(BASE_INPUT);
    expect(result.row_count).toBe(0);
    expect(result.buffer).toBeInstanceOf(Buffer);

    const rows = await parseExcelRows(result.buffer);
    expect(rows.length).toBe(0);
  });
});

async function parseExcelRows(body: Buffer): Promise<Record<string, string>[]> {
  const workbook = new ExcelJS.Workbook();
  // @ts-expect-error bun-types and @types/node declare structurally incompatible Buffer shapes; body is a valid Buffer at runtime
  await workbook.xlsx.load(body);
  const ws = workbook.getWorksheet("Audit Trail");
  if (!ws) return [];

  const headers: string[] = [];
  ws.getRow(1).eachCell((cell, colNumber) => {
    headers[colNumber] = cell.value ? String(cell.value) : "";
  });

  const rows: Record<string, string>[] = [];
  ws.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const rowData: Record<string, string> = {};
    for (let colNumber = 1; colNumber < headers.length; colNumber++) {
      const header = headers[colNumber];
      if (!header) continue;
      const cellVal = row.getCell(colNumber).value;
      rowData[header] = cellVal !== null && cellVal !== undefined ? String(cellVal) : "";
    }
    rows.push(rowData);
  });
  return rows;
}
