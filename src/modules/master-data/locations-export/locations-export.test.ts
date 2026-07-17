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
              { id: "loc-1", code: "CIAN", name: "Cianjur", type: "origin", isActive: true },
            ]),
        }),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { locationsExportService } = await import("./locations-export.service");
const { locationsTemplateService } =
  await import("../locations-template/locations-template.service");

describe("Locations export & template services", () => {
  it("successfully exports locations to Excel buffer", async () => {
    const buffer = await locationsExportService({
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(buffer).toBeInstanceOf(Buffer);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
  });

  it("successfully generates locations template", async () => {
    const buffer = await locationsTemplateService();
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
