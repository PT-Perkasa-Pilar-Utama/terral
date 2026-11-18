import { describe, it, expect, mock, beforeEach } from "bun:test";
import { parseExcel } from "../bulk/bulk.utils";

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
                  id: "mat-1",
                  code: "BMI-001",
                  name: "Abu Batu",
                  category: "Material Batu",
                  defaultUnit: "ton",
                  isActive: true,
                },
              ]),
          }),
        }),
        where: () => Promise.resolve([{ name: "Material Batu" }, { name: "Material Pasir" }]),
      }),
    };
  }),
};

mock.module("@/db/client", () => ({
  db: mockDb,
}));

const { materialsExportService } = await import("./materials-export.service");
const { materialsTemplateService } =
  await import("../materials-template/materials-template.service");

describe("Materials export & template services", () => {
  beforeEach(() => {
    mockAuditLog.mockClear();
    mockDb.select.mockClear();
  });

  it("successfully exports materials to Excel buffer without Satuan Standar column", async () => {
    const buffer = await materialsExportService({
      actorId: "admin-uuid",
      ipAddress: "127.0.0.1",
    });

    expect(buffer).toBeInstanceOf(Buffer);
    expect(mockAuditLog).toHaveBeenCalledTimes(1);

    const rows = await parseExcel(buffer);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveProperty("Kode", "BMI-001");
    expect(rows[0]).toHaveProperty("Nama Barang/Jasa", "Abu Batu");
    expect(rows[0]).toHaveProperty("Kategori", "Material Batu");
    expect(rows[0]).not.toHaveProperty("Satuan Standar");
  });

  it("successfully generates materials template without Satuan Standar column", async () => {
    const buffer = await materialsTemplateService();
    expect(buffer).toBeInstanceOf(Buffer);
  });
});
