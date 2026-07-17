import { findCategories } from "../master-data.repository";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { db } from "@/db/client";

export type CategoriesExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

function getCategoryTypeLabel(type: string): string {
  switch (type) {
    case "customer":
      return "PELANGGAN";
    case "supplier":
      return "PEMASOK";
    case "material":
      return "BARANG DAN JASA";
    case "vehicle":
      return "KENDARAAN";
    case "unit":
      return "UNIT JUAL DAN BELI";
    default:
      return type;
  }
}

export async function categoriesExportService(
  input: CategoriesExportServiceInput,
): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await findCategories({ isActive: true }, tx);
    const headers = ["Jenis Kategori", "Nama Kategori"];
    const rows = list.map((c) => ({
      "Jenis Kategori": getCategoryTypeLabel(c.type),
      "Nama Kategori": c.name,
    }));

    const buffer = await exportToExcel("Kategori", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "category",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
