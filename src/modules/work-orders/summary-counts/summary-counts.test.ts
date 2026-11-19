import { describe, it, expect, beforeEach, mock } from "bun:test";
import { NextRequest } from "next/server";

let mockRows: Array<{ status: string; count: number }> = [];

mock.module("@/db/client", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          groupBy: async () => mockRows,
        }),
      }),
    }),
  },
}));

const { getWorkOrderSummaryCounts } =
  await import("../work-orders-repository-impl/work-order-summary-counts.queries");
const { summaryCountsService } = await import("./summary-counts.service");
const { summaryCountsHandler } = await import("./summary-counts.handler");
const { workOrderSummaryCountsResponseSchema } = await import("./summary-counts.schema");

describe("Work Order Summary Counts", () => {
  beforeEach(() => {
    mockRows = [];
  });

  describe("getWorkOrderSummaryCounts query & service", () => {
    it("returns correct aggregate counts when both statuses exist", async () => {
      mockRows = [
        { status: "ongoing", count: 7 },
        { status: "ready_to_process", count: 4 },
      ];

      const counts = await summaryCountsService();
      expect(counts).toEqual({
        ongoing: 7,
        ready_to_process: 4,
      });
    });

    it("defaults missing statuses to 0 when no rows exist in database", async () => {
      mockRows = [];

      const counts = await summaryCountsService();
      expect(counts).toEqual({
        ongoing: 0,
        ready_to_process: 0,
      });
    });

    it("defaults ready_to_process to 0 if only ongoing status exists", async () => {
      mockRows = [{ status: "ongoing", count: 12 }];

      const counts = await summaryCountsService();
      expect(counts).toEqual({
        ongoing: 12,
        ready_to_process: 0,
      });
    });

    it("defaults ongoing to 0 if only ready_to_process status exists", async () => {
      mockRows = [{ status: "ready_to_process", count: 3 }];

      const counts = await summaryCountsService();
      expect(counts).toEqual({
        ongoing: 0,
        ready_to_process: 3,
      });
    });

    it("safely handles string-encoded counts from SQL aggregate", async () => {
      // Postgres COUNT() returns bigint which drizzle can parse as string/number
      mockRows = [
        { status: "ongoing", count: "15" as unknown as number },
        { status: "ready_to_process", count: "8" as unknown as number },
      ];

      const counts = await getWorkOrderSummaryCounts();
      expect(counts).toEqual({
        ongoing: 15,
        ready_to_process: 8,
      });
    });
  });

  describe("summaryCountsHandler HTTP integration", () => {
    it("returns HTTP 200 with success envelope and validated schema data", async () => {
      mockRows = [
        { status: "ongoing", count: 10 },
        { status: "ready_to_process", count: 2 },
      ];

      const req = new NextRequest("http://localhost:3000/api/v1/work-orders/summary-counts");
      const res = await summaryCountsHandler(req);

      expect(res.status).toBe(200);
      const json = await res.json();

      expect(json).toEqual({
        success: true,
        data: {
          ongoing: 10,
          ready_to_process: 2,
        },
      });

      const parsed = workOrderSummaryCountsResponseSchema.safeParse(json);
      expect(parsed.success).toBe(true);
    });

    it("handles unexpected errors gracefully via jsonFromUnknown", async () => {
      mockRows = null as unknown as Array<{ status: string; count: number }>;

      const req = new NextRequest("http://localhost:3000/api/v1/work-orders/summary-counts");
      const res = await summaryCountsHandler(req);

      expect(res.status).toBe(500);
      const json = await res.json();
      expect(json.success).toBe(false);
      expect(json.error.code).toBe("INTERNAL_ERROR");
    });
  });
});
