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
        where: () => ({
          orderBy: () =>
            Promise.resolve([
              {
                id: "driver-1",
                code: "9001",
                name: "Baban Firmansyah",
                idCardNumber: "3201011234567890",
                driverLicenseNumber: "B-0011223344",
                phone: "0812-0000-0000",
                isActive: true,
              },
            ]),
        }),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { driversExportService } = await import("./drivers-export.service");
const { driversTemplateService } = await import("../drivers-template/drivers-template.service");

describe("Drivers export & template services", () => {
  it("successfully exports drivers to Excel buffer", async () => {
    const buffer = await driversExportService({
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(buffer).toBeInstanceOf(Buffer);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
  });

  it("successfully generates drivers template", async () => {
    const buffer = await driversTemplateService();
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
