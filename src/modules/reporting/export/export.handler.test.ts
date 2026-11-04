import { describe, it, expect, beforeEach, mock, spyOn } from "bun:test";
import { NextRequest } from "next/server";
import { RateLimitedError, ValidationError } from "@/lib/errors";
import type { AuthUser } from "@/middleware/auth";
import { createFakeDb, fakeDbState } from "@/db/__tests__/fake-db";

let rateLimitIncr: () => Promise<number> = async () => 1;
mock.module("@/lib/redis", () => ({
  redis: {
    incr: () => rateLimitIncr(),
    expire: async () => 1,
    ttl: async () => 60,
    decr: async () => 0,
  },
}));

const dbState = fakeDbState;
mock.module("@/db/client", () => ({ db: createFakeDb(dbState) }));

const { reportingExportHandler } = await import("./export.handler");
const { auditService } = await import("@/modules/audit/audit.service");

const mockUser: AuthUser = {
  id: "user-uuid-1",
  role: "super_admin",
  jti: "jti-1",
};

const VALID_QUERY = "date_from=2026-10-01&date_to=2026-10-20";

function exportRequest(
  report: string,
  query: string,
  headers: Record<string, string> = {},
): { req: NextRequest; ctx: { params: Promise<{ report: string }> } } {
  const req = new NextRequest(`http://localhost:3000/api/v1/reporting/${report}/export?${query}`, {
    headers,
  });
  return { req, ctx: { params: Promise.resolve({ report }) } };
}

describe("reportingExportHandler", () => {
  beforeEach(() => {
    rateLimitIncr = async () => 1;
    dbState.entityRows = [];
    dbState.reportRows = [];
    dbState.auditValues = [];
    dbState.transactions = 0;
  });

  it("throws ValidationError when the report type is unknown", async () => {
    const { req, ctx } = exportRequest("unknown-report", VALID_QUERY);

    await expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when date_to is before date_from", async () => {
    const { req, ctx } = exportRequest("sale-material", "date_from=2026-10-20&date_to=2026-10-01");

    await expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(
      "Tanggal akhir tidak boleh lebih awal dari tanggal awal",
    );
  });

  it("throws ValidationError when quantity_type is used on a non-sale-haulage report", async () => {
    const { req, ctx } = exportRequest("purchase-material", `${VALID_QUERY}&quantity_type=loading`);

    await expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(
      "Jenis kuantitas hanya berlaku untuk laporan penjualan jasa angkut",
    );
  });

  it("throws ValidationError when quantity_type is not a known value", async () => {
    const { req, ctx } = exportRequest("sale-haulage", `${VALID_QUERY}&quantity_type=both`);

    await expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(ValidationError);
  });

  it("throws RateLimitedError once the user passes 5 exports in a minute", async () => {
    rateLimitIncr = async () => 6;
    const { req, ctx } = exportRequest("sale-material", VALID_QUERY);

    await expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(RateLimitedError);
  });

  it("returns the workbook as an attachment with its row count", async () => {
    const { req, ctx } = exportRequest("sale-material", VALID_QUERY);

    const response = await reportingExportHandler(req, mockUser, ctx);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toContain(
      'filename="Rekapitulasi_Penjualan_Material_',
    );
    expect(response.headers.get("X-Row-Count")).toBe("0");
  });

  it("passes the first forwarded client IP to the audit entry", async () => {
    const log = spyOn(auditService, "log");
    log.mockClear();
    try {
      const { req, ctx } = exportRequest("sale-material", VALID_QUERY, {
        "x-forwarded-for": "10.0.0.7, 10.0.0.1",
      });

      await reportingExportHandler(req, mockUser, ctx);

      expect(log).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ ipAddress: "10.0.0.7" }),
      );
    } finally {
      log.mockRestore();
    }
  });

  it("still exports when Redis is unavailable for the rate limiter", async () => {
    rateLimitIncr = async () => {
      throw new Error("redis unavailable");
    };
    const { req, ctx } = exportRequest("sale-material", VALID_QUERY);

    const response = await reportingExportHandler(req, mockUser, ctx);

    expect(response.status).toBe(200);
  });
});
