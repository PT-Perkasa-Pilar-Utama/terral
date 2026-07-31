import { findActiveMaterials } from "../master-data.repository";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { db } from "@/db/client";
import { stripDeletedSuffix } from "@/lib/utils";

export type MaterialsExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

export async function materialsExportService(input: MaterialsExportServiceInput): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await findActiveMaterials(tx);
    const headers = ["Kode", "Nama Barang/Jasa", "Kategori", "Satuan Standar"];
    const rows = list.map((m) => ({
      Kode: m.code,
      "Nama Barang/Jasa": m.name,
      Kategori: stripDeletedSuffix(m.category),
      "Satuan Standar": m.defaultUnit,
    }));

    const buffer = await exportToExcel("Barang dan Jasa", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "material",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
