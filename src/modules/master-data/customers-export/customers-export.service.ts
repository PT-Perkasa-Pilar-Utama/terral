import { findActiveCustomers } from "../master-data.repository";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { db } from "@/db/client";
import { stripDeletedSuffix } from "@/lib/utils";

export type CustomersExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

export async function customersExportService(input: CustomersExportServiceInput): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await findActiveCustomers(tx);
    const headers = ["Kode", "Nama Pelanggan", "Kategori", "Inisial"];
    const rows = list.map((c) => ({
      Kode: c.code,
      "Nama Pelanggan": c.name,
      Kategori: stripDeletedSuffix(c.category),
      Inisial: c.inisial,
    }));

    const buffer = await exportToExcel("Pelanggan", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "customer",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
