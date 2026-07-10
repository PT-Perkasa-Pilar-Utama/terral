import { db } from "@/db/client";
import { drivers } from "@/db/schema";
import { eq } from "drizzle-orm";
import { exportToExcel } from "../bulk/bulk.utils";
import { auditService } from "@/modules/audit/audit.service";

export type DriversExportServiceInput = {
  actorId: string;
  ipAddress: string | null;
};

export async function driversExportService(input: DriversExportServiceInput): Promise<Buffer> {
  const { actorId, ipAddress } = input;

  return await db.transaction(async (tx) => {
    const list = await tx
      .select()
      .from(drivers)
      .where(eq(drivers.isActive, true))
      .orderBy(drivers.code);

    const headers = ["Kode Sopir", "Nama Sopir", "No. KTP", "No. SIM", "No. Telepon"];
    const rows = list.map((item) => ({
      "Kode Sopir": item.code,
      "Nama Sopir": item.name,
      "No. KTP": item.idCardNumber || "",
      "No. SIM": item.driverLicenseNumber || "",
      "No. Telepon": item.phone || "",
    }));

    const buffer = await exportToExcel("Sopir", headers, rows);

    // Audit log the export itself
    await auditService.log(tx, {
      userId: actorId,
      module: "master_data",
      entityType: "driver",
      entityId: crypto.randomUUID(),
      action: "audit_export",
      beforeState: null,
      afterState: { count: list.length },
      ipAddress,
    });

    return buffer;
  });
}
