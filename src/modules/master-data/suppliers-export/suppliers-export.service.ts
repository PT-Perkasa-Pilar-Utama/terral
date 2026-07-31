import { db } from "@/db/client";
import { suppliers, categories } from "@/db/schema";
import { eq, getTableColumns } from "drizzle-orm";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { stripDeletedSuffix } from "@/lib/utils";

export type SuppliersExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

const supplierColumnsWithCategory = {
  ...getTableColumns(suppliers),
  category: categories.name,
};

export async function suppliersExportService(input: SuppliersExportServiceInput): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await tx
      .select(supplierColumnsWithCategory)
      .from(suppliers)
      .innerJoin(categories, eq(suppliers.categoryId, categories.id))
      .where(eq(suppliers.isActive, true))
      .orderBy(suppliers.code);

    const headers = ["Kode Pemasok", "Nama Pemasok", "Kategori Pemasok", "Inisial Pemasok"];
    const rows = list.map((item) => ({
      "Kode Pemasok": item.code,
      "Nama Pemasok": item.name,
      "Kategori Pemasok": stripDeletedSuffix(item.category),
      "Inisial Pemasok": item.inisial,
    }));

    const buffer = await exportToExcel("Pemasok", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "supplier",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
