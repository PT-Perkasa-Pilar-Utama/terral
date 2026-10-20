import { describe, it, expect, mock, beforeEach } from "bun:test";
import { NextRequest } from "next/server";

let mockRows: Array<{ id: string; name: string }> = [];

// Mock @/db/client
mock.module("@/db/client", () => {
  const selectDistinctMock = (_fields: unknown) => {
    const queryMock = {
      from: () => queryMock,
      innerJoin: () => queryMock,
      leftJoin: () => queryMock,
      where: () => queryMock,
      orderBy: async () => mockRows,
    };
    return queryMock;
  };
  return { db: { selectDistinct: selectDistinctMock } };
});

const { filterOptionsHandler } = await import("./filter-options.handler");

const VALID_UUID_1 = "11111111-1111-4111-8111-111111111111";
const VALID_UUID_2 = "22222222-2222-4222-8222-222222222222";

describe("Reporting: Filter Options - Handler", () => {
  beforeEach(() => {
    mockRows = [];
  });

  it("handles request with bracketed query parameters correctly", async () => {
    mockRows = [{ id: VALID_UUID_2, name: "Lokasi Asal" }];
    const url = `http://localhost/api/v1/reporting/purchase-haulage/filter-options?filter=origin&date_from=2026-10-01&date_to=2026-10-20&supplier_id[]=${VALID_UUID_1}`;
    const req = new NextRequest(url);
    const res = await filterOptionsHandler(
      req,
      {},
      {
        params: Promise.resolve({ report: "purchase-haulage" }),
      },
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toHaveLength(1);
  });

  it("handles request with unbracketed query parameters correctly", async () => {
    mockRows = [{ id: VALID_UUID_2, name: "Lokasi Asal" }];
    const url = `http://localhost/api/v1/reporting/purchase-haulage/filter-options?filter=origin&date_from=2026-10-01&date_to=2026-10-20&supplier_id=${VALID_UUID_1}`;
    const req = new NextRequest(url);
    const res = await filterOptionsHandler(
      req,
      {},
      {
        params: Promise.resolve({ report: "purchase-haulage" }),
      },
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.data).toHaveLength(1);
  });

  it("rejects invalid date parameters with ValidationError", async () => {
    const url = `http://localhost/api/v1/reporting/purchase-haulage/filter-options?filter=supplier&date_from=2026-10-25&date_to=2026-10-20`;
    const req = new NextRequest(url);
    expect(
      filterOptionsHandler(
        req,
        {},
        {
          params: Promise.resolve({ report: "purchase-haulage" }),
        },
      ),
    ).rejects.toThrow();
  });

  it("rejects missing report parameter", async () => {
    const url = `http://localhost/api/v1/reporting/purchase-haulage/filter-options?filter=supplier&date_from=2026-10-01&date_to=2026-10-20`;
    const req = new NextRequest(url);
    expect(
      filterOptionsHandler(
        req,
        {},
        {
          params: Promise.resolve({}),
        },
      ),
    ).rejects.toThrow();
  });

  it("rejects invalid report parameter", async () => {
    const url = `http://localhost/api/v1/reporting/unknown-report/filter-options?filter=supplier&date_from=2026-10-01&date_to=2026-10-20`;
    const req = new NextRequest(url);
    expect(
      filterOptionsHandler(
        req,
        {},
        {
          params: Promise.resolve({ report: "unknown-report" }),
        },
      ),
    ).rejects.toThrow();
  });

  it("rejects invalid query schema with details", async () => {
    const url = `http://localhost/api/v1/reporting/purchase-haulage/filter-options?filter=invalid_filter`;
    const req = new NextRequest(url);
    expect(
      filterOptionsHandler(
        req,
        {},
        {
          params: Promise.resolve({ report: "purchase-haulage" }),
        },
      ),
    ).rejects.toThrow();
  });
});
