import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";
import { reportingExportHandler } from "./export.handler";
import { RateLimitedError, ValidationError } from "@/lib/errors";
import type { AuthUser } from "@/middleware/auth";

let mockIncrValue = 1;
mock.module("@/lib/redis", () => ({
  redis: {
    incr: mock(async () => mockIncrValue),
    expire: mock(async () => 1),
  },
}));

const mockUser: AuthUser = {
  id: "user-uuid-1",
  role: "super_admin",
  jti: "jti-1",
};

describe("reportingExportHandler", () => {
  beforeEach(() => {
    mockIncrValue = 1;
  });

  it("throws ValidationError when report type is unknown", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/reporting/unknown-report/export?date_from=2026-10-01&date_to=2026-10-20",
    );
    const ctx = { params: Promise.resolve({ report: "unknown-report" }) };

    expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(ValidationError);
  });

  it("throws ValidationError when date_to is before date_from", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/reporting/sale-material/export?date_from=2026-10-20&date_to=2026-10-01",
    );
    const ctx = { params: Promise.resolve({ report: "sale-material" }) };

    expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(
      "Tanggal akhir tidak boleh lebih awal dari tanggal awal",
    );
  });

  it("throws ValidationError when quantity_type is used on non-sale-haulage report", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/reporting/purchase-material/export?date_from=2026-10-01&date_to=2026-10-20&quantity_type=loading",
    );
    const ctx = { params: Promise.resolve({ report: "purchase-material" }) };

    expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(
      "Jenis kuantitas hanya berlaku untuk laporan penjualan jasa angkut",
    );
  });

  it("enforces rate limit: throws RateLimitedError on more than 5 requests per minute", async () => {
    mockIncrValue = 6;
    const req = new NextRequest(
      "http://localhost:3000/api/v1/reporting/sale-material/export?date_from=2026-10-01&date_to=2026-10-20",
    );
    const ctx = { params: Promise.resolve({ report: "sale-material" }) };

    expect(reportingExportHandler(req, mockUser, ctx)).rejects.toThrow(RateLimitedError);
  });
});
