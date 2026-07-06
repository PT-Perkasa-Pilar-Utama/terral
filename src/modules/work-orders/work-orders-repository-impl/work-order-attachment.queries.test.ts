import { describe, it, expect } from "bun:test";
import { findWorkOrderAttachments } from "./work-order-attachment.queries";
import type { Tx } from "./types";

describe("findWorkOrderAttachments", () => {
  it("sorts attachments by category order (mandatory first, others last) and then by uploadedAt", async () => {
    // We mock the Drizzle client chain: select().from().where()
    const mockRows = [
      { id: "1", category: "others", uploadedAt: new Date("2026-01-01T10:00:00Z") },
      {
        id: "2",
        category: "surat_penerimaan_tujuan",
        uploadedAt: new Date("2026-01-01T10:00:00Z"),
      },
      { id: "3", category: "surat_jalan_perusahaan", uploadedAt: new Date("2026-01-01T12:00:00Z") },
      { id: "4", category: "surat_jalan_perusahaan", uploadedAt: new Date("2026-01-01T11:00:00Z") },
      { id: "5", category: "surat_penjualan_asal", uploadedAt: new Date("2026-01-01T10:00:00Z") },
      { id: "6", category: "surat_jalan_asal", uploadedAt: new Date("2026-01-01T10:00:00Z") },
      { id: "7", category: "others", uploadedAt: new Date("2026-01-01T09:00:00Z") },
    ];

    const mockTx = {
      select: () => ({
        from: () => ({
          where: () => Promise.resolve(mockRows),
        }),
      }),
    } as unknown as Tx;

    const result = await findWorkOrderAttachments("work-order-1", mockTx);

    // Expected order:
    // 1. surat_jalan_perusahaan (id: 4 - earlier)
    // 2. surat_jalan_perusahaan (id: 3 - later)
    // 3. surat_jalan_asal (id: 6)
    // 4. surat_penjualan_asal (id: 5)
    // 5. surat_penerimaan_tujuan (id: 2)
    // 6. others (id: 7 - earlier)
    // 7. others (id: 1 - later)

    const resultIds = result.map((r) => r.id);
    expect(resultIds).toEqual(["4", "3", "6", "5", "2", "7", "1"]);

    // Verify categories explicitly
    const resultCategories = result.map((r) => r.category);
    expect(resultCategories).toEqual([
      "surat_jalan_perusahaan",
      "surat_jalan_perusahaan",
      "surat_jalan_asal",
      "surat_penjualan_asal",
      "surat_penerimaan_tujuan",
      "others",
      "others",
    ]);
  });
});
