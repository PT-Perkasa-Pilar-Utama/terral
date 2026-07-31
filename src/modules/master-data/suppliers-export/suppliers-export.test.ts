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
          where: () => ({
            orderBy: () =>
              Promise.resolve([
                {
                  id: "supp-1",
                  code: "SUPP0001",
                  name: "PT Tarabatuh Manunggal",
                  inisial: "TTM",
                  category: "Perusahaan",
                },
              ]),
          }),
        }),
        where: () => Promise.resolve([{ name: "PT" }]),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { suppliersExportService } = await import("./suppliers-export.service");
const { suppliersTemplateService } =
  await import("../suppliers-template/suppliers-template.service");

describe("Suppliers export & template services", () => {
  it("successfully exports suppliers to Excel buffer", async () => {
    const buffer = await suppliersExportService({
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });
    expect(buffer).toBeInstanceOf(Buffer);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);
  });

  it("successfully generates suppliers template", async () => {
    const buffer = await suppliersTemplateService();
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
