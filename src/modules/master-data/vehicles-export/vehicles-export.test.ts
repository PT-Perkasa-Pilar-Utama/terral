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
          leftJoin: () => ({
            where: () => ({
              orderBy: () =>
                Promise.resolve([
                  {
                    id: "veh-1",
                    plateNumber: "B 1234 CD",
                    vehicleType: "external",
                    capacity: "15",
                    length: 640,
                    width: 235,
                    height: 170,
                    volume: "25.568",
                    categoryName: "Tronton",
                    supplierName: "PT Tarabatuh Manunggal",
                  },
                ]),
            }),
          }),
        }),
        where: () => Promise.resolve([{ name: "Tronton" }, { name: "Engkel" }]),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { vehiclesExportService } = await import("./vehicles-export.service");
const { vehiclesTemplateService } = await import("../vehicles-template/vehicles-template.service");

describe("Vehicles export & template services", () => {
  it("successfully exports vehicles to Excel buffer", async () => {
    const buffer = await vehiclesExportService({
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(buffer).toBeInstanceOf(Buffer);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
  });

  it("successfully generates vehicles template", async () => {
    const buffer = await vehiclesTemplateService();
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
