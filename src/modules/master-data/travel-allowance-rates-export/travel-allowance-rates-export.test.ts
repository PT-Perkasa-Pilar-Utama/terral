import { describe, it, expect, mock } from "bun:test";

const mockAuditLog = mock(() => Promise.resolve());
mock.module("@/modules/audit/audit.service", () => ({
  auditService: { log: mockAuditLog },
}));

const mockDb = {
  transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(mockDb),
  select: mock(() => {
    return {
      from: () => ({
        innerJoin: () => ({
          innerJoin: () => ({
            innerJoin: () => ({
              where: () => ({
                orderBy: () =>
                  Promise.resolve([
                    {
                      id: "rate-1",
                      amount: "150000",
                      origin_name: "Cianjur",
                      destination_name: "Ciawi",
                      vehicle_category: "Tronton",
                    },
                  ]),
              }),
            }),
          }),
        }),
        where: () => Promise.resolve([{ name: "Tronton" }]),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { travelAllowanceRatesExportService } =
  await import("./travel-allowance-rates-export.service");
const { travelAllowanceRatesTemplateService } =
  await import("../travel-allowance-rates-template/travel-allowance-rates-template.service");

describe("Travel allowance rates export & template services", () => {
  it("successfully exports rates to Excel buffer", async () => {
    const buffer = await travelAllowanceRatesExportService({
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(buffer).toBeInstanceOf(Buffer);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
  });

  it("successfully generates rates template", async () => {
    const buffer = await travelAllowanceRatesTemplateService();
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
