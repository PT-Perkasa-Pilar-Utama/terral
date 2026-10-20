import { db } from "@/db/client";
import { vehicles, categories, suppliers } from "@/db/schema";
import { eq, getTableColumns } from "drizzle-orm";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";
import { stripDeletedSuffix } from "@/lib/utils";

export type VehiclesExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

const vehicleColumnsWithRelations = {
  ...getTableColumns(vehicles),
  category: categories.name,
  supplierName: suppliers.name,
};

export async function vehiclesExportService(input: VehiclesExportServiceInput): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await tx
      .select(vehicleColumnsWithRelations)
      .from(vehicles)
      .innerJoin(categories, eq(vehicles.vehicleCategoryId, categories.id))
      .leftJoin(suppliers, eq(vehicles.supplierId, suppliers.id))
      .where(eq(vehicles.isActive, true))
      .orderBy(vehicles.plateNumber);

    const headers = [
      "Nopol Kendaraan",
      "P (CM)",
      "L (CM)",
      "T (CM)",
      "Volume (M3)",
      "Kategori Kendaraan",
      "Jenis Kendaraan",
      "Nama Pemasok Kendaraan",
    ];
    const rows = list.map((item) => ({
      "Nopol Kendaraan": item.plateNumber,
      "P (CM)": item.length || "",
      "L (CM)": item.width || "",
      "T (CM)": item.height || "",
      "Volume (M3)": item.volume ? Number(item.volume).toFixed(2) : "",
      "Jenis Kendaraan": stripDeletedSuffix(item.category),
      "Kategori Kendaraan": item.vehicleType.toUpperCase(),
      "Nama Pemasok Kendaraan": item.supplierName ? stripDeletedSuffix(item.supplierName) : "",
    }));

    const buffer = await exportToExcel("Kendaraan", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "vehicle",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
