/* eslint-disable */
import { describe, it, expect, beforeEach, afterEach, mock, spyOn } from "bun:test";
import { exportService } from "./export.service";
import ExcelJS from "exceljs";
import { auditService } from "../audit.service";

declare global {
  var __useAuditExportMocks: boolean | undefined;
}

const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});
let auditSpy: ReturnType<typeof spyOn> | null = null;

// Set toggle to true for this test suite
globalThis.__useAuditExportMocks = true;

// 1. Mock S3 Helpers using the global toggle delegator pattern
let lastS3UploadedKey: string | null = null;
let lastS3UploadedBody: any = null;
let s3ShouldFail = false;

mock.module("@/lib/s3", () => {
  return {
    putObject: async (input: { key: string; body: unknown; contentType: string }) => {
      if (!globalThis.__useAuditExportMocks) {
        const original = require("../../../lib/s3?original");
        return original.putObject(input);
      }
      if (s3ShouldFail) {
        throw new Error("S3 Upload Failed");
      }
      lastS3UploadedKey = input.key;
      lastS3UploadedBody = input.body;
    },
    presignedGetUrl: (key: string) => {
      if (!globalThis.__useAuditExportMocks) {
        const original = require("../../../lib/s3?original");
        return original.presignedGetUrl(key);
      }
      return `https://s3.example.test/dev/${key}?sig=mock`;
    },
    s3Key: (key: string) => {
      const original = require("../../../lib/s3?original");
      return original.s3Key(key);
    },
  };
});

// 3. Mock Database Client using the global toggle delegator pattern
let mockAuditLogsData: Array<Record<string, unknown>> = [];
let dbTransactionCalled = false;

const selectMock = (_fields?: unknown) => {
  const chain: any = {
    from: () => chain,
    leftJoin: () => chain,
    where: () => chain,
    orderBy: () => chain,
    then: (resolve: any) => resolve(mockAuditLogsData),
  };
  return chain;
};

const insertMock = (_table: unknown) => {
  return {
    values: async () => ({}),
  };
};

const dbMock = {
  select: selectMock,
  insert: insertMock,
  transaction: async <T>(cb: (tx: unknown) => Promise<T>): Promise<T> => {
    dbTransactionCalled = true;
    const txMock = {
      select: selectMock,
      insert: insertMock,
    };
    return cb(txMock);
  },
};

mock.module("@/db/client", () => {
  return {
    get db() {
      if (!globalThis.__useAuditExportMocks) {
        const original = require("../../../db/client?original");
        return original.db;
      }
      return dbMock;
    },
    get sql() {
      const original = require("../../../db/client?original");
      return original.sql;
    },
    get schema() {
      const original = require("../../../db/client?original");
      return original.schema;
    },
  };
});

describe("exportService", () => {
  beforeEach(() => {
    globalThis.__useAuditExportMocks = true;
    lastS3UploadedKey = null;
    lastS3UploadedBody = null;
    s3ShouldFail = false;
    mockAuditLogsData = [];
    dbTransactionCalled = false;
    mockAuditLog.mockClear();
    auditSpy = spyOn(auditService, "log").mockImplementation(mockAuditLog);
  });

  afterEach(() => {
    // Reset toggle to prevent leakage to other test files
    globalThis.__useAuditExportMocks = false;
    if (auditSpy) {
      auditSpy.mockRestore();
    }
  });

  const BASE_INPUT = {
    actorId: "actor-uuid-123",
    ipAddress: "192.168.1.1",
    include_raw: false,
  };

  it("successfully exports audit logs to S3 and creates an audit entry for the export itself", async () => {
    mockAuditLogsData = [
      {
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
      },
    ];

    const result = await exportService(BASE_INPUT);

    expect(result.row_count).toBe(1);
    expect(result.download_url).toContain("exports/audit/");
    expect(result.expires_at).toBeDefined();
    expect(dbTransactionCalled).toBe(true);

    // Verify S3 upload key and body
    expect(lastS3UploadedKey).toContain("exports/audit/");
    expect(lastS3UploadedKey).toContain(".xlsx");
    expect(lastS3UploadedBody).toBeInstanceOf(Buffer);

    // Parse generated Excel workbook using exceljs
    const rows = await parseExcelRows(lastS3UploadedBody);
    expect(rows.length).toBe(1);
    expect(rows[0]!["Pengguna"]).toBe("Pengguna Satu");
    expect(rows[0]!["Modul"]).toBe("work_orders");
    expect(rows[0]!["Aksi"]).toBe("submit");
    expect(rows[0]!["Alamat IP"]).toBe("127.0.0.1");

    // Verify audit log entry
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
    const auditPayload = mockAuditLog.mock.calls[0]![1] as Record<string, unknown>;
    expect(auditPayload.userId).toBe("actor-uuid-123");
    expect(auditPayload.module).toBe("audit");
    expect(auditPayload.entityType).toBe("audit");
    expect(auditPayload.action).toBe("audit_export");
    expect(auditPayload.ipAddress).toBe("192.168.1.1");
  });

  it("includes raw data columns in Excel sheet if include_raw is true", async () => {
    mockAuditLogsData = [
      {
        id: "log-uuid-1",
        module: "work_orders",
        entityType: "work_order",
        entityId: "wo-uuid-999",
        action: "submit",
        beforeState: { status: "ongoing" },
        afterState: { status: "ready_to_process" },
        ipAddress: "127.0.0.1",
        createdAt: new Date("2026-06-05T10:00:00Z"),
        user: { id: "user-uuid", name: "Pengguna Satu", username: "user1" },
      },
    ];

    await exportService({
      ...BASE_INPUT,
      include_raw: true,
    });

    const rows = await parseExcelRows(lastS3UploadedBody);
    expect(rows[0]!["Data Sebelum (Raw)"]).toBe('{"status":"ongoing"}');
    expect(rows[0]!["Data Sesudah (Raw)"]).toBe('{"status":"ready_to_process"}');
  });

  it("handles empty results by exporting a spreadsheet with no data rows", async () => {
    mockAuditLogsData = [];
    const result = await exportService(BASE_INPUT);
    expect(result.row_count).toBe(0);
    expect(result.download_url).toBeDefined();

    const rows = await parseExcelRows(lastS3UploadedBody);
    expect(rows.length).toBe(0);
  });

  it("bubbles up error if S3 upload fails", async () => {
    s3ShouldFail = true;

    await expect(exportService(BASE_INPUT)).rejects.toThrow("S3 Upload Failed");
  });
});

async function parseExcelRows(body: any): Promise<Record<string, string>[]> {
  const workbook = new ExcelJS.Workbook();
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
