/* eslint-disable */
import { describe, it, expect, beforeEach, mock } from "bun:test";
import { exportService } from "./export.service";
import { exportHandler } from "./export.handler";
import { RateLimitedError } from "@/lib/errors";
import { auditLogs } from "@/db/schema/audit";
import * as XLSX from "xlsx";
import type { NextRequest } from "next/server";

// 1. Mock S3 Helpers
let lastS3UploadedKey: string | null = null;
let lastS3UploadedBody: unknown = null;

mock.module("@/lib/s3", () => ({
  putObject: async (input: { key: string; body: unknown }) => {
    lastS3UploadedKey = input.key;
    lastS3UploadedBody = input.body;
  },
  presignedGetUrl: (key: string) => `https://s3.example.test/dev/${key}?sig=mock`,
}));

// 2. Mock Redis
let redisIncrCount = 0;
let redisExpireSet = false;
let redisShouldFail = false;

mock.module("@/lib/redis", () => ({
  redis: {
    incr: async (_key: string) => {
      if (redisShouldFail) throw new Error("Redis connection lost");
      redisIncrCount++;
      return redisIncrCount;
    },
    expire: async (_key: string, _seconds: number) => {
      if (redisShouldFail) throw new Error("Redis connection lost");
      redisExpireSet = true;
      return 1;
    },
  },
}));

// 3. Mock Database Client
let mockAuditLogsData: Array<Record<string, unknown>> = [];
let mockAuditLogVal: unknown = null;
let dbTransactionCalled = false;

mock.module("@/db/client", () => {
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
      values: async (val: unknown) => {
        mockAuditLogVal = val;
        return {};
      },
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

  return {
    db: dbMock,
  };
});

describe("exportService", () => {
  beforeEach(() => {
    lastS3UploadedKey = null;
    lastS3UploadedBody = null;
    redisIncrCount = 0;
    redisExpireSet = false;
    redisShouldFail = false;
    mockAuditLogsData = [];
    mockAuditLogVal = null;
    dbTransactionCalled = false;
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

    // Parse generated XLSX workbook
    const workbook = XLSX.read(lastS3UploadedBody as Buffer, { type: "buffer" });
    expect(workbook.SheetNames[0]).toBe("Audit Trail");
    const ws = workbook.Sheets["Audit Trail"];
    const rows = XLSX.utils.sheet_to_json(ws!) as Array<Record<string, string>>;

    expect(rows.length).toBe(1);
    expect(rows[0]!["Pengguna"]).toBe("Pengguna Satu");
    expect(rows[0]!["Modul"]).toBe("work_orders");
    expect(rows[0]!["Aksi"]).toBe("submit");
    expect(rows[0]!["Alamat IP"]).toBe("127.0.0.1");

    // Verify audit log entry
    expect(mockAuditLogVal).not.toBeNull();
    const loggedVal = mockAuditLogVal as Record<string, unknown>;
    expect(loggedVal.userId).toBe("actor-uuid-123");
    expect(loggedVal.module).toBe("audit");
    expect(loggedVal.entityType).toBe("audit");
    expect(loggedVal.action).toBe("audit_export");
    expect(loggedVal.ipAddress).toBe("192.168.1.1");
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

    const workbook = XLSX.read(lastS3UploadedBody as Buffer, { type: "buffer" });
    const ws = workbook.Sheets["Audit Trail"];
    const rows = XLSX.utils.sheet_to_json(ws!) as Array<Record<string, string>>;

    expect(rows[0]!["Data Sebelum (Raw)"]).toBe('{"status":"ongoing"}');
    expect(rows[0]!["Data Sesudah (Raw)"]).toBe('{"status":"ready_to_process"}');
  });
});

describe("exportHandler", () => {
  beforeEach(() => {
    redisIncrCount = 0;
    redisExpireSet = false;
    redisShouldFail = false;
  });

  const mockUser = {
    id: "user-uuid-123",
    role: "super_admin" as const,
    jti: "token-jti",
  };

  it("throws RateLimitedError if user requests more than 5 exports within one minute", async () => {
    const mockReq = {
      json: async () => ({}),
      headers: {
        get: (name: string) => (name === "x-forwarded-for" ? "192.168.1.1" : null),
      },
    } as unknown as NextRequest;

    // Call 5 times - should pass
    for (let i = 0; i < 5; i++) {
      await exportHandler(mockReq, mockUser);
    }

    // Call 6th time - should throw
    await expect(exportHandler(mockReq, mockUser)).rejects.toThrow(RateLimitedError);
    expect(redisExpireSet).toBe(true);
  });

  it("gracefully bypasses rate limit if Redis throws an error", async () => {
    redisShouldFail = true;

    const mockReq = {
      json: async () => ({}),
      headers: {
        get: (name: string) => (name === "x-forwarded-for" ? "192.168.1.1" : null),
      },
    } as unknown as NextRequest;

    // Should complete successfully without throwing
    const res = await exportHandler(mockReq, mockUser);
    expect(res.status).toBe(200);
  });
});

describe("exportService error scenarios", () => {
  const BASE_INPUT = {
    actorId: "actor-uuid-123",
    ipAddress: "192.168.1.1",
    include_raw: false,
  };

  it("handles empty results by exporting a spreadsheet with no data rows", async () => {
    mockAuditLogsData = [];
    const result = await exportService(BASE_INPUT);
    expect(result.row_count).toBe(0);
    expect(result.download_url).toBeDefined();

    const workbook = XLSX.read(lastS3UploadedBody as Buffer, { type: "buffer" });
    const ws = workbook.Sheets["Audit Trail"];
    const rows = XLSX.utils.sheet_to_json(ws!) as Array<Record<string, string>>;
    expect(rows.length).toBe(0);
  });

  it("bubbles up error if S3 upload fails", async () => {
    // Override s3 mock temporarily to throw error
    mock.module("@/lib/s3", () => ({
      putObject: async () => {
        throw new Error("S3 Upload Failed");
      },
      presignedGetUrl: () => "https://s3.example.test",
    }));

    await expect(exportService(BASE_INPUT)).rejects.toThrow("S3 Upload Failed");

    // Restore s3 mock
    mock.module("@/lib/s3", () => ({
      putObject: async (input: { key: string; body: unknown }) => {
        lastS3UploadedKey = input.key;
        lastS3UploadedBody = input.body;
      },
      presignedGetUrl: (key: string) => `https://s3.example.test/dev/${key}?sig=mock`,
    }));
  });
});
