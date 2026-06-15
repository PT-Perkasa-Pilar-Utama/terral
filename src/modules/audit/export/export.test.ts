import { describe, it, expect, beforeEach, afterEach, mock, spyOn } from "bun:test";
import { exportService } from "./export.service";
import ExcelJS from "exceljs";
import { auditService } from "../audit.service";

type QueryNode = Promise<unknown> & {
  from: () => QueryNode;
  leftJoin: () => QueryNode;
  where: () => QueryNode;
  orderBy: () => QueryNode;
};

declare global {
  var __useAuditExportMocks: boolean | undefined;
}

const mockAuditLog = mock(async (_tx: unknown, _input: unknown) => {});
let auditSpy: ReturnType<typeof spyOn> | null = null;

// Set toggle to true for this test suite
globalThis.__useAuditExportMocks = true;

// Mock Database Client using the global toggle delegator pattern
let mockAuditLogsData: Array<Record<string, unknown>> = [];
let dbTransactionCalled = false;

// Every terminal in the export query resolves to the same rows, so the node is
// a real Promise carrying the rows with chain methods returning itself.
const selectMock = (_fields?: unknown): QueryNode => {
  const node: QueryNode = Object.assign(Promise.resolve(mockAuditLogsData), {
    from: () => node,
    leftJoin: () => node,
    where: () => node,
    orderBy: () => node,
    limit: () => node,
  });
  return node;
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

  it("successfully exports audit logs and creates an audit entry for the export itself", async () => {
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
    expect(result.buffer).toBeInstanceOf(Buffer);
    expect(dbTransactionCalled).toBe(true);

    // Parse generated Excel workbook using exceljs
    const rows = await parseExcelRows(result.buffer);
    expect(rows.length).toBe(1);
    expect(rows[0]!["Pengguna"]).toBe("Pengguna Satu");
    expect(rows[0]!["Tanggal & Waktu"]).toBe("05/06/2026 17:00:00");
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

    const result = await exportService({
      ...BASE_INPUT,
      include_raw: true,
    });

    const rows = await parseExcelRows(result.buffer);
    expect(rows[0]!["Data Sebelum (Raw)"]).toBe('{"status":"ongoing"}');
    expect(rows[0]!["Data Sesudah (Raw)"]).toBe('{"status":"ready_to_process"}');
  });

  it("handles empty results by exporting a spreadsheet with no data rows", async () => {
    mockAuditLogsData = [];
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
